import { useEffect, type ReactNode } from 'react'
import {
  Navigate,
  Outlet,
  Route,
  Routes,
  useLocation,
} from 'react-router-dom'
import { AppLayout } from './components/AppLayout'
import { useAuth } from './context/AuthContext'
import { EventDataProvider } from './context/EventDataContext'
import { AdminEventsPage } from './pages/AdminEventsPage'
import { AdminLocationsPage } from './pages/AdminLocationsPage'
import { EventsPage } from './pages/EventsPage'
import { LoginPage } from './pages/LoginPage'
import { MyEventsPage } from './pages/MyEventsPage'

function LoadingScreen() {
  return (
    <div className="loading-screen">
      <span className="loading-mark">e+</span>
      <div className="loading-bar"><span /></div>
    </div>
  )
}

function ScrollToTop() {
  const { pathname } = useLocation()

  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: 'auto' })
  }, [pathname])

  return null
}

function ProtectedRoute() {
  const { user, loading } = useAuth()
  if (loading) return <LoadingScreen />
  if (!user) return <Navigate replace to="/login" />
  return <Outlet />
}

function AdminRoute({ children }: { children: ReactNode }) {
  const { profile, loading } = useAuth()
  if (loading) return <LoadingScreen />
  if (profile?.role !== 'admin') return <Navigate replace to="/eventos" />
  return children
}

function AuthenticatedApp() {
  return (
    <EventDataProvider>
      <AppLayout />
    </EventDataProvider>
  )
}

export default function App() {
  return (
    <>
      <ScrollToTop />
      <Routes>
        <Route element={<LoginPage />} path="/login" />
        <Route element={<ProtectedRoute />}>
          <Route element={<AuthenticatedApp />}>
            <Route element={<Navigate replace to="/eventos" />} index />
            <Route element={<EventsPage />} path="/eventos" />
            <Route element={<MyEventsPage />} path="/meus-eventos" />
            <Route
              element={<AdminRoute><AdminEventsPage /></AdminRoute>}
              path="/admin/eventos"
            />
            <Route
              element={<AdminRoute><AdminLocationsPage /></AdminRoute>}
              path="/admin/locais"
            />
          </Route>
        </Route>
        <Route element={<Navigate replace to="/eventos" />} path="*" />
      </Routes>
    </>
  )
}
