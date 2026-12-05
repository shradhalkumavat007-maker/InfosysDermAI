import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { MockAuthProvider } from '@/context/AuthContext';
import { AppLayout } from '@/components/layout/AppLayout';
import { ProtectedRoute } from '@/components/ProtectedRoute';

import { LandingPage } from '@/pages/public/LandingPage';
import { UnauthorizedPage } from '@/pages/public/UnauthorizedPage';
import { NotFoundPage } from '@/pages/public/NotFoundPage';
import { LoginPage } from '@/pages/auth/LoginPage';

import { DashboardPage } from '@/pages/dashboard/DashboardPage';
import { DoctorDashboard } from '@/pages/dashboard/DoctorDashboard';
import { AdminDashboard } from '@/pages/dashboard/AdminDashboard';
import { CasesPage, NewCasePage, CaseDetailPage } from '@/pages/cases/CasesPage';
import { UploadPage, AnalysisPage } from '@/pages/analysis/UploadPage';
import { AppointmentsPage } from '@/pages/appointments/AppointmentsPage';
import { DiseaseGuidePage } from '@/pages/knowledge/DiseaseGuidePage';
import { HistoryPage } from '@/pages/history/HistoryPage';
import { ReportsPage, ReportDetailPage } from '@/pages/reports/ReportsPage';
import { NotificationsPage } from '@/pages/notifications/NotificationsPage';
import {
  SettingsPage,
  AboutPage,
  ResearchPage,
  MLDashboardPage,
} from '@/pages/profile/SettingsPage';

function App() {
  return (
    <MockAuthProvider>
      <BrowserRouter>
        <Routes>
          {/* Public routes */}
          <Route path="/" element={<LandingPage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<Navigate to="/login" replace />} />
          <Route path="/register-doctor" element={<Navigate to="/login?portal=clinician" replace />} />
          <Route path="/setup-admin" element={<Navigate to="/login?portal=admin" replace />} />
          <Route path="/forgot-password" element={<Navigate to="/login" replace />} />
          <Route path="/reset-password" element={<Navigate to="/login" replace />} />
          <Route path="/unauthorized" element={<UnauthorizedPage />} />
          <Route path="/about" element={<AboutPage />} />

          {/* Protected app routes */}
          <Route
            element={
              <ProtectedRoute>
                <AppLayout />
              </ProtectedRoute>
            }
          >
            <Route path="/dashboard" element={<DashboardPage />} />
            <Route path="/appointments" element={<AppointmentsPage />} />
            <Route path="/disease-info" element={<DiseaseGuidePage />} />
            <Route path="/cases" element={<CasesPage />} />
            <Route path="/cases/new" element={<NewCasePage />} />
            <Route path="/cases/:caseId" element={<CaseDetailPage />} />
            <Route path="/upload" element={<UploadPage />} />
            <Route path="/analysis/:analysisId" element={<AnalysisPage />} />
            <Route path="/history" element={<HistoryPage />} />
            <Route path="/reports" element={<ReportsPage />} />
            <Route path="/reports/:reportId" element={<ReportDetailPage />} />
            <Route path="/notifications" element={<NotificationsPage />} />
            <Route path="/settings" element={<SettingsPage />} />

            {/* Role-specific */}
            <Route
              path="/clinician"
              element={
                <ProtectedRoute roles={['clinician']}>
                  <DoctorDashboard />
                </ProtectedRoute>
              }
            />
            <Route
              path="/research"
              element={
                <ProtectedRoute roles={['researcher']}>
                  <ResearchPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/ml-dashboard"
              element={
                <ProtectedRoute roles={['ml_engineer']}>
                  <MLDashboardPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin"
              element={
                <ProtectedRoute roles={['admin']}>
                  <AdminDashboard />
                </ProtectedRoute>
              }
            />
          </Route>

          {/* 404 */}
          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </BrowserRouter>
    </MockAuthProvider>
  );
}

export default App;
