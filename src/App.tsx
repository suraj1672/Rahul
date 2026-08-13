import { Routes, Route, Navigate } from 'react-router-dom'
import { UserProvider, useUser } from '@/contexts/UserContext'
import Layout from '@/components/Layout'
import Landing from '@/pages/Landing'
import Welcome from '@/pages/Welcome'
import ConnectDevice from '@/pages/ConnectDevice'
import BaselineTest from '@/pages/BaselineTest'
import Dashboard from '@/pages/Dashboard'
import TestRun from '@/pages/TestRun'
import TestResult from '@/pages/TestResult'
import History from '@/pages/History'
import Assessments from '@/pages/Assessments'
import Profile from '@/pages/Profile'
import AboutStress from '@/pages/AboutStress'
import MusicRecommendations from '@/pages/MusicRecommendations'
import TestResultsAnalysis from '@/pages/TestResultsAnalysis'
import AdaptiveMusic from '@/pages/AdaptiveMusic'

function OnboardingRedirect() {
  const { onboarding } = useUser()
  if (!onboarding.deviceConnected) return <Navigate to="/connect" replace />
  if (!onboarding.baselineDone) return <Navigate to="/baseline" replace />
  return <Navigate to="/dashboard" replace />
}

function AppRoutes() {
  const { user } = useUser()

  if (!user) {
    return (
      <Routes>
        <Route path="/" element={<Landing />} />
        <Route path="/signup" element={<Welcome />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    )
  }

  return (
    <Routes>
      <Route path="/" element={<Layout />}>
        <Route index element={<OnboardingRedirect />} />
        <Route path="connect" element={<ConnectDevice />} />
        <Route path="baseline" element={<BaselineTest />} />
        <Route path="dashboard" element={<Dashboard />} />
        <Route path="assessments" element={<Assessments />} />
        <Route path="test/:testId" element={<TestRun />} />
        <Route path="test/:testId/result" element={<TestResult />} />
        <Route path="results" element={<TestResultsAnalysis />} />
        <Route path="music" element={<MusicRecommendations />} />
        <Route path="adaptive-music" element={<AdaptiveMusic />} />
        <Route path="history" element={<History />} />
        <Route path="profile" element={<Profile />} />
        <Route path="about" element={<AboutStress />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  )
}

export default function App() {
  return (
    <UserProvider>
      <AppRoutes />
    </UserProvider>
  )
}
