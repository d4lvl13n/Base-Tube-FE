import React, { useEffect, useRef } from 'react';
import { SignedIn, SignedOut, useClerk } from '@clerk/clerk-react';
import { Navigate, useLocation } from 'react-router-dom';
import { pluginConsentReturn } from '../../utils/pluginConsentReturn';

// Clerk normally navigates after authentication. A restored session or a
// sign-in in another tab can instead leave us on an already signed-in route.
function ResumeConsent({ destination }: { destination: string }) {
  const clerk = useClerk();
  const attempted = useRef<string>();
  useEffect(() => {
    if (attempted.current === destination) return;
    attempted.current = destination;
    void clerk.redirectWithAuth(destination).catch(() => { /* Keep the direct link available. */ });
  }, [clerk, destination]);

  return <a className="block p-6 text-white underline" referrerPolicy="no-referrer" href={destination}>
    Continue to Base.Tube consent
  </a>;
}

export default function AuthPageRoute({ children }: { children: React.ReactNode }) {
  const location = useLocation();
  const { destination, replace } = pluginConsentReturn(location);
  if (replace) return <Navigate to={{ pathname: location.pathname, ...replace }} replace />;
  return <>
    <SignedOut>{children}</SignedOut>
    {destination && <SignedIn><ResumeConsent destination={destination} /></SignedIn>}
  </>;
}
