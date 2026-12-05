import { useMockAuth } from '@/hooks/useMockAuth';
import { PatientDashboard } from '@/pages/dashboard/PatientDashboard';
import { DoctorDashboard } from '@/pages/dashboard/DoctorDashboard';
import { AdminDashboard } from '@/pages/dashboard/AdminDashboard';

export function DashboardPage() {
  const { user } = useMockAuth();

  if (user?.role === 'clinician') {
    return <DoctorDashboard />;
  }

  if (user?.role === 'admin') {
    return <AdminDashboard />;
  }

  // Default to Patient Dashboard for 'patient', 'researcher', 'ml_engineer', or unassigned
  return <PatientDashboard />;
}
