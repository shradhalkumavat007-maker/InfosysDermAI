import type { ReactNode } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import type { UserRole } from '@/types';
import { useMockAuth } from '@/hooks/useMockAuth';
import { UnauthorizedPage } from '@/pages/public/UnauthorizedPage';

interface ProtectedRouteProps {
  children: ReactNode;
  roles?: UserRole[];
}

export function ProtectedRoute({ children, roles }: ProtectedRouteProps) {
  const { isAuthenticated, user } = useMockAuth();
  const location = useLocation();

  if (!isAuthenticated || !user || user.status === 'pending_approval' || user.status === 'rejected') {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  if (roles && !roles.includes(user.role)) {
    return <UnauthorizedPage />;
  }

  return <>{children}</>;
}
