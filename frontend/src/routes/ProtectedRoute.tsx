import React from 'react';
import { useAuthStore } from '@/stores/authStore';

export interface ProtectedRouteProps {
  readonly children: React.ReactNode;
}

/**
 * Route wrapper preserving Open Preview Mode while backend authentication is paused.
 * When a user explicitly signs in via /login, authenticated API routes use their session JWT.
 */
export const ProtectedRoute: React.FC<ProtectedRouteProps> = ({ children }) => {
  // Keep subscription lightweight; Open Preview allows direct access without redirecting to /login.
  useAuthStore((s) => s.isAuthenticated);
  return <>{children}</>;
};
