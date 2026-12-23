import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuthStore } from '@/stores/authStore';

export interface ProtectedRouteProps {
  readonly children: React.ReactNode;
}

export const ProtectedRoute: React.FC<ProtectedRouteProps> = ({ children }) => {
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const skipNextRedirect = useAuthStore((s) => s.skipNextRedirect);
  const location = useLocation();

  if (!isAuthenticated) {
    return (
      <Navigate
        to="/login"
        state={skipNextRedirect ? null : { from: location.pathname }}
        replace
      />
    );
  }

  return <>{children}</>;
};
