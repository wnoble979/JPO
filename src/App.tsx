import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { useAuthStore } from '@/store/authStore'
import AppShell from '@/components/layout/AppShell'
import LoginPage from '@/pages/LoginPage'
import NotFoundPage from '@/pages/NotFoundPage'

// Admin pages
import AdminOverview from '@/pages/admin/AdminOverview'
import ApplicationPipeline from '@/pages/admin/ApplicationPipeline'
import IntelligenceInbox from '@/pages/admin/IntelligenceInbox'
import CompanyRegistry from '@/pages/admin/CompanyRegistry'
import RevenueMonitor from '@/pages/admin/RevenueMonitor'
import UserManagement from '@/pages/admin/UserManagement'
import NotificationCentre from '@/pages/admin/NotificationCentre'

// Officer pages
import OfficerApplications from '@/pages/officer/OfficerApplications'
import OfficerSiteVisits from '@/pages/officer/OfficerSiteVisits'
import OfficerGazette from '@/pages/officer/OfficerGazette'

// EPA pages
import EPACompliance from '@/pages/epa/EPACompliance'
import EPAGeoFenceAlerts from '@/pages/epa/EPAGeoFenceAlerts'
import EPAForwardedReports from '@/pages/epa/EPAForwardedReports'
import EPACertificates from '@/pages/epa/EPACertificates'

import ProtectedRoute from '@/components/auth/ProtectedRoute'
import type { UserRole } from '@/types'

function RoleRedirect() {
  const { role } = useAuthStore()
  if (role === 'MINERALS_COMMISSION') return <Navigate to="/officer/applications" replace />
  if (role === 'EPA_OFFICER') return <Navigate to="/epa/compliance" replace />
  return <Navigate to="/dashboard" replace />
}

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={<LoginPage />} />

        {/* Admin routes */}
        <Route element={<ProtectedRoute allowedRoles={['MINERIGHT_ADMIN', 'MINERALS_COMMISSION', 'EPA_OFFICER'] as UserRole[]} />}>
          <Route element={<AppShell />}>
            {/* Root redirect */}
            <Route path="/" element={<RoleRedirect />} />

            {/* Admin-only */}
            <Route element={<ProtectedRoute allowedRoles={['MINERIGHT_ADMIN']} />}>
              <Route path="/dashboard" element={<AdminOverview />} />
              <Route path="/dashboard/companies" element={<CompanyRegistry />} />
              <Route path="/dashboard/revenue" element={<RevenueMonitor />} />
              <Route path="/dashboard/users" element={<UserManagement />} />
              <Route path="/dashboard/notifications" element={<NotificationCentre />} />
            </Route>

            {/* Admin + Commission */}
            <Route element={<ProtectedRoute allowedRoles={['MINERIGHT_ADMIN', 'MINERALS_COMMISSION']} />}>
              <Route path="/dashboard/applications" element={<ApplicationPipeline />} />
            </Route>

            {/* Admin + EPA */}
            <Route element={<ProtectedRoute allowedRoles={['MINERIGHT_ADMIN', 'EPA_OFFICER']} />}>
              <Route path="/dashboard/intelligence" element={<IntelligenceInbox />} />
            </Route>

            {/* Commission officer routes */}
            <Route element={<ProtectedRoute allowedRoles={['MINERALS_COMMISSION']} />}>
              <Route path="/officer" element={<Navigate to="/officer/applications" replace />} />
              <Route path="/officer/applications" element={<OfficerApplications />} />
              <Route path="/officer/site-visits" element={<OfficerSiteVisits />} />
              <Route path="/officer/gazette" element={<OfficerGazette />} />
            </Route>

            {/* EPA officer routes */}
            <Route element={<ProtectedRoute allowedRoles={['EPA_OFFICER']} />}>
              <Route path="/epa" element={<Navigate to="/epa/compliance" replace />} />
              <Route path="/epa/compliance" element={<EPACompliance />} />
              <Route path="/epa/alerts" element={<EPAGeoFenceAlerts />} />
              <Route path="/epa/reports" element={<EPAForwardedReports />} />
              <Route path="/epa/certificates" element={<EPACertificates />} />
            </Route>
          </Route>
        </Route>

        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </BrowserRouter>
  )
}
