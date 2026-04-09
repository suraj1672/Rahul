// ============================================================
// NeuroCalm – ESP32 firmware
// Reads EEG samples from Arduino Nano via UART2,
// runs FFT per window, and pushes band-power features to
// Firebase Realtime Database.
//
// Firebase path for live features:
//   eeg_stream/features/<DEVICE_ID>
// So the web app selects this NodeMCU by its numeric ID.
// ============================================================

#include <WiFi.h>
#include <Firebase_ESP_Client.h>
#include <ArduinoFFT.h>
#include "addons/TokenHelper.h"
#include "addons/RTDBHelper.h"

// ---------- Device ID (change per board: 1, 2, 3, ...) ----------
#define DEVICE_ID "1"

// ---------- WiFi ----------
#define WIFI_SSID     "Airtel_yolabs_apr"
#define WIFI_PASSWORD "yolabs4321"

// ---------- Firebase ----------
#define API_KEY      "AIzaSyBvlsWQJO2iK-2RxUTE0yb5EDXthY-eXMg"
#define DATABASE_URL "https://eeg-sensor-default-rtdb.firebaseio.com/"

// ---------- UART2 → Nano ----------
static const int     RX2_PIN   = 16;
static const int     TX2_PIN   = 17;
static const uint32_t LINK_BAUD = 57600;

HardwareSerial NanoSerial(2);

// ---------- EEG / FFT ----------
static const uint16_t SAMPLE_RATE_HZ = 256;
static const uint16_t N              = 256;  // 1-second window

double vReal[N];
double vImag[N];
ArduinoFFT<double> FFT(vReal, vImag, N, SAMPLE_RATE_HZ);

uint16_t bufIndex    = 0;
uint32_t windowIndex = 0;
String   currentLabel = "NONE";
String   sessionId    = "";

// ---------- Firebase objects ----------
FirebaseData   fbdo;
FirebaseAuth   auth;
FirebaseConfig config;

// ---------- Line buffer for UART ----------
String lineBuf;

// ----------------------------------------------------------
//  Helpers
// ----------------------------------------------------------
bool parseCsvSample(const String& s, String& labelOut, float& signalOut) {
  int comma = s.indexOf(',');
  if (comma <= 0) return false;
  labelOut = s.substring(0, comma);
  String sig = s.substring(comma + 1);
  sig.trim();
  if (sig.length() == 0) return false;
  signalOut = sig.toFloat();
  return true;
}

// Band power: sum FFT magnitudes across Hz range
double bandPower(double* mag, double fLow, double fHigh) {
  int lowBin  = (int)ceil(fLow);
  int highBin = (int)floor(fHigh);
  if (lowBin  < 1)       lowBin  = 1;
  if (highBin > (int)(N / 2)) highBin = N / 2;
  double sum = 0;
  for (int i = lowBin; i <= highBin; i++) sum += mag[i];
  return sum;
}

// ----------------------------------------------------------
//  Session management
// ----------------------------------------------------------
void startNewSession(const String& label) {
  currentLabel = label;
  sessionId    = String(millis());
  bufIndex     = 0;
  windowIndex  = 0;

  Serial.println("[Session] NEW id=" + sessionId + " label=" + currentLabel);

  if (!Firebase.ready()) return;

  FirebaseJson meta;
  meta.set("label",        currentLabel);
  meta.set("startTs",      (int)millis());
  meta.set("sampleRateHz", (int)SAMPLE_RATE_HZ);
  meta.set("fftWindowN",   (int)N);
  meta.set("deviceId",     DEVICE_ID);

  String metaPath = "/eeg_stream/sessions/" + sessionId + "/_meta";
  Firebase.RTDB.setJSON(&fbdo, metaPath.c_str(), &meta);
}

// ----------------------------------------------------------
//  Send features to Firebase
//  Live path:    eeg_stream/features/<DEVICE_ID>   ← web app reads this
//  History path: eeg_stream/sessions/<sessionId>/features/<windowIndex>
// ----------------------------------------------------------
void sendFeaturesToFirebase(double dominantHz,
                            double deltaP, double thetaP, double alphaP,
                            double betaP,  double gammaP) {
  if (!Firebase.ready() || sessionId.length() == 0) return;

  double total = deltaP + thetaP + alphaP + betaP + gammaP;
  if (total <= 0) total = 1.0;

  // ---- Stress index: higher alpha relative to beta = calmer ----
  double alphaNorm = alphaP / total;
  double betaNorm  = betaP  / total;
  // 0.0 = max stress, 1.0 = max calm (clamped)
  double stressIndex = alphaNorm / (alphaNorm + betaNorm + 0.001);

  FirebaseJson json;
  json.set("deviceId",    DEVICE_ID);
  json.set("label",       currentLabel);
  json.set("ts",          (int)millis());
  json.set("dominantHz",  dominantHz);
  json.set("alpha",       alphaNorm);
  json.set("beta",        betaNorm);
  json.set("theta",       thetaP / total);
  json.set("stressIndex", stressIndex);

  FirebaseJson bands;
  bands.set("delta", deltaP / total);   // 0.5–4 Hz
  bands.set("theta", thetaP / total);   // 4–8 Hz
  bands.set("alpha", alphaNorm);        // 8–13 Hz
  bands.set("beta",  betaNorm);         // 13–30 Hz
  bands.set("gamma", gammaP / total);   // 30–45 Hz
  json.set("bands", bands);

  // ---- Write live features (web app reads this) ----
  String livePath = "/eeg_stream/features/" + String(DEVICE_ID);
  Firebase.RTDB.setJSON(&fbdo, livePath.c_str(), &json);

  // ---- Write session history ----
  String histPath = "/eeg_stream/sessions/" + sessionId + "/features/" + String(windowIndex++);
  Firebase.RTDB.setJSON(&fbdo, histPath.c_str(), &json);

  if (fbdo.httpCode() < 0) {
    Serial.print("[Firebase] error: ");
    Serial.println(fbdo.errorReason());
  } else {
    Serial.print("[Firebase] sent window ");
    Serial.print(windowIndex - 1);
    Serial.print("  dominant=");
    Serial.print(dominantHz, 1);
    Serial.print("Hz  alpha=");
    Serial.print(alphaNorm, 3);
    Serial.print("  stress=");
    Serial.println(stressIndex, 3);
  }
}

// ----------------------------------------------------------
//  Compute FFT and upload one window
// ----------------------------------------------------------
void computeFFTAndUpload() {
  // Remove DC offset
  double mean = 0;
  for (int i = 0; i < N; i++) mean += vReal[i];
  mean /= N;
  for (int i = 0; i < N; i++) {
    vReal[i] -= mean;
    vImag[i]  = 0.0;
  }

  FFT.windowing(FFTWindow::Hamming, FFTDirection::Forward);
  FFT.compute(FFTDirection::Forward);
  FFT.complexToMagnitude();

  // Dominant frequency
  double maxMag = 0;
  int    maxBin = 1;
  for (int i = 1; i <= (int)(N / 2); i++) {
    if (vReal[i] > maxMag) { maxMag = vReal[i]; maxBin = i; }
  }
  double dominantHz = (double)maxBin * ((double)SAMPLE_RATE_HZ / (double)N);

  double deltaP = bandPower(vReal, 0.5,  4.0);
  double thetaP = bandPower(vReal, 4.0,  8.0);
  double alphaP = bandPower(vReal, 8.0,  13.0);
  double betaP  = bandPower(vReal, 13.0, 30.0);
  double gammaP = bandPower(vReal, 30.0, 45.0);

  sendFeaturesToFirebase(dominantHz, deltaP, thetaP, alphaP, betaP, gammaP);
}

// ----------------------------------------------------------
//  Handle a line received from Nano
// ----------------------------------------------------------
void handleNanoLine(String line) {
  line.trim();
  if (line.length() == 0) return;

  // "START <LABEL>"
  if (line.startsWith("START ")) {
    String label = line.substring(6);
    label.trim();
    if (label.length() == 0) label = "NONE";
    startNewSession(label);
    return;
  }

  // "DONE"
  if (line == "DONE") {
    Serial.println("[Session] DONE: " + sessionId);
    if (Firebase.ready() && sessionId.length() > 0) {
      FirebaseJson end;
      end.set("endTs",   (int)millis());
      end.set("windows", (int)windowIndex);
      String endPath = "/eeg_stream/sessions/" + sessionId + "/_end";
      Firebase.RTDB.setJSON(&fbdo, endPath.c_str(), &end);
    }
    return;
  }

  // "LABEL,signal"
  String labelOut;
  float  sig = 0;
  if (parseCsvSample(line, labelOut, sig)) {
    if (sessionId.length() == 0) startNewSession(labelOut);
    currentLabel = labelOut;

    vReal[bufIndex] = (double)sig;
    bufIndex++;

    if (bufIndex >= N) {
      bufIndex = 0;
      computeFFTAndUpload();
    }
  }
}

// ----------------------------------------------------------
//  setup / loop
// ----------------------------------------------------------
void setup() {
  Serial.begin(115200);
  delay(200);
  Serial.println("\n====  NeuroCalm ESP32  ====");
  Serial.print  ("Device ID : ");
  Serial.println(DEVICE_ID);

  NanoSerial.begin(LINK_BAUD, SERIAL_8N1, RX2_PIN, TX2_PIN);

  // WiFi
  WiFi.begin(WIFI_SSID, WIFI_PASSWORD);
  Serial.print("Connecting to WiFi");
  while (WiFi.status() != WL_CONNECTED) { delay(300); Serial.print("."); }
  Serial.println();
  Serial.print("WiFi OK  IP: ");
  Serial.println(WiFi.localIP());

  // Firebase
  config.api_key      = API_KEY;
  config.database_url = DATABASE_URL;

  if (Firebase.signUp(&config, &auth, "", "")) {
    Serial.println("Firebase anonymous auth OK");
  } else {
    Serial.print("Firebase auth failed: ");
    Serial.println(config.signer.signupError.message.c_str());
  }

  config.token_status_callback = tokenStatusCallback;
  Firebase.begin(&config, &auth);
  Firebase.reconnectWiFi(true);
  Serial.println("Firebase ready.");
  Serial.println("Commands via Serial: 1=EYES_OPEN  2=EYES_CLOSED  3=TASK");
}

void loop() {
  // Serial commands from PC → Nano
  if (Serial.available()) {
    char cmd = Serial.read();
    if (cmd == '1') { NanoSerial.write('1'); Serial.println("[CMD] → Nano: 1 (EYES_OPEN)");   }
    if (cmd == '2') { NanoSerial.write('2'); Serial.println("[CMD] → Nano: 2 (EYES_CLOSED)"); }
    if (cmd == '3') { NanoSerial.write('3'); Serial.println("[CMD] → Nano: 3 (TASK)");        }
  }

  // Read Nano UART stream
  while (NanoSerial.available()) {
    char c = (char)NanoSerial.read();
    if (c == '\n') {
      String line = lineBuf;
      lineBuf = "";
      handleNanoLine(line);
    } else if (c != '\r') {
      if (lineBuf.length() < 200) lineBuf += c;
      else                         lineBuf  = "";
    }
  }
}
