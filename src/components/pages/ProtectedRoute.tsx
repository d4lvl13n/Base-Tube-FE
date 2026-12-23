import React from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { useUser } from '@clerk/clerk-react';
import { Navigate, useLocation } from 'react-router-dom';
import { AuthMethod } from '../../types/auth';

const ProtectedRoute: React.FC<{ children: React.ReactNode; /** Shown until the account is known. */ fallback?: React.ReactNode }> = ({ children, fallback = <div>Loading...</div> }) => {
  const { isAuthenticated, isRestoring, step } = useAuth();
  const { isSignedIn, isLoaded: isClerkLoaded } = useUser();
  const location = useLocation();
  const authMethod = localStorage.getItem('auth_method') as AuthMethod;

  // Only check relevant loading state based on auth method
  const isLoading = authMethod === AuthMethod.WEB3 
    ? isRestoring || step === 'CONNECTING_WALLET' || step === 'CHECKING_NETWORK' || step === 'REQUESTING_SIGNATURE'
    : !isClerkLoaded;

  if (isLoading) {
    return <>{fallback}</>;
  }

  const isAuthorized = authMethod === AuthMethod.WEB3 ? isAuthenticated : isSignedIn;

  if (!isAuthorized) {
    // The sign-in brings the person back here, and shows the wallet first to who used one.
    return <Navigate to="/sign-in" state={{ from: location, wallet: authMethod === AuthMethod.WEB3 }} replace />;
  }

  return <>{children}</>;
};

export default ProtectedRoute;
