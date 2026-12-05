import { Link } from 'react-router-dom';
import { ShieldAlert } from 'lucide-react';
import { useMockAuth } from '@/hooks/useMockAuth';

export function UnauthorizedPage() {
  const { user } = useMockAuth();
  const dashboardPath =
    user?.role === 'admin'
      ? '/admin'
      : user?.role === 'clinician'
        ? '/clinician'
        : '/dashboard';

  return (
    <div className="flex min-h-screen items-center justify-center bg-cool-100 px-4">
      <div className="card max-w-md p-8 text-center animate-fade-in">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-amber-50 text-amber-600">
          <ShieldAlert className="h-7 w-7" />
        </div>
        <h1 className="mt-4 text-xl font-bold text-navy-900">Access denied</h1>
        <p className="mt-2 text-sm text-cool-600">
          You don't have permission to view this page with your current role. If you believe this is an error,
          contact your administrator.
        </p>
        <div className="mt-6 flex justify-center gap-3">
          <Link to={dashboardPath} className="btn-primary px-4 py-2 text-sm">
            Go to Dashboard
          </Link>
          <Link to="/" className="btn-secondary px-4 py-2 text-sm">
            Home
          </Link>
        </div>
      </div>
    </div>
  );
}
