import React, { useEffect } from 'react';
import { Loader2 } from 'lucide-react';
import type { AppRoute } from '../../App';
import type { UserRole } from '../../types';

const AuthCheckingFallback: React.FC = () => (
  <div className="min-h-[75vh] flex flex-col items-center justify-center gap-3 text-zinc-400">
    <Loader2 className="w-8 h-8 animate-spin text-[#E5A93C]" />
    <span className="text-xs font-mono uppercase tracking-widest">Verifying session...</span>
  </div>
);

export interface ProtectedRouteProps {
  isAuthenticated: boolean;
  isAuthChecking: boolean;
  userRole?: UserRole;
  requiredRole?: 'organizer';
  onRedirect: (targetRoute: AppRoute, message?: string) => void;
  children: React.ReactNode;
}

export const ProtectedRoute: React.FC<ProtectedRouteProps> = ({
  isAuthenticated,
  isAuthChecking,
  userRole,
  requiredRole,
  onRedirect,
  children,
}) => {
  const isAuthorized =
    isAuthenticated && (!requiredRole || userRole === requiredRole);

  useEffect(() => {
    if (isAuthChecking) return;

    if (!isAuthenticated) {
      onRedirect('login', 'Please sign in to access this page.');
      return;
    }

    if (requiredRole === 'organizer' && userRole !== 'organizer') {
      onRedirect('my-tickets', 'An organizer account is required to access that page.');
    }
  }, [isAuthChecking, isAuthenticated, requiredRole, userRole, onRedirect]);

  if (isAuthChecking) {
    return <AuthCheckingFallback />;
  }

  if (!isAuthorized) {
    return null;
  }

  return <>{children}</>;
};

export interface GuestOnlyRouteProps {
  isAuthenticated: boolean;
  isAuthChecking: boolean;
  userRole?: UserRole;
  requirePendingSignup?: boolean;
  hasPendingSignup?: boolean;
  onRedirect: (targetRoute: AppRoute, message?: string) => void;
  children: React.ReactNode;
}

export const GuestOnlyRoute: React.FC<GuestOnlyRouteProps> = ({
  isAuthenticated,
  isAuthChecking,
  userRole,
  requirePendingSignup = false,
  hasPendingSignup = false,
  onRedirect,
  children,
}) => {
  const shouldRedirectAuthenticated = !isAuthChecking && isAuthenticated;
  const shouldRedirectMissingSignup =
    !isAuthChecking && !isAuthenticated && requirePendingSignup && !hasPendingSignup;

  useEffect(() => {
    if (shouldRedirectAuthenticated) {
      onRedirect(userRole === 'organizer' ? 'organizer' : 'my-tickets');
      return;
    }

    if (shouldRedirectMissingSignup) {
      onRedirect('signup', 'Please create an account first to verify your email.');
    }
  }, [
    shouldRedirectAuthenticated,
    shouldRedirectMissingSignup,
    userRole,
    onRedirect,
  ]);

  if (isAuthChecking) {
    return <AuthCheckingFallback />;
  }

  if (isAuthenticated || (requirePendingSignup && !hasPendingSignup)) {
    return null;
  }

  return <>{children}</>;
};
