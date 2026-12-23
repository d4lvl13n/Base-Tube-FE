import React, { useEffect, useRef, useState } from 'react';
import { useClerk, useUser } from '@clerk/clerk-react';
import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import { pluginConsentReturn } from '../../../utils/pluginConsentReturn';
import { join } from '../../copy/join';
import { Button, buttonClass, EmptyState, Working } from '../../ui';
import { HOME } from '../nav';
import { JoinMessage } from './JoinMessage';
import { askedReturn, savedReturn, SIGN_IN } from './returnTo';

/** Clerk leaves for the next page by itself. Past this, the person is given the way. */
const LEAVING_MS = 4000;

const Checking = () => <JoinMessage><p role="status"><Working>{join.checking}</Working></p></JoinMessage>;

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
  return <JoinMessage><a className={buttonClass({ variant: 'solid' })} referrerPolicy="no-referrer" href={destination}>{join.toConsent}</a></JoinMessage>;
}

/** Someone signed in has nothing to do here. A stale tab or a rejected return is never treated as an authorization. */
function AlreadyIn({ arrived }: { arrived: boolean }) {
  const { state } = useLocation();
  const navigate = useNavigate();
  const [leaving, setLeaving] = useState(arrived);
  useEffect(() => {
    if (!leaving) return;
    const timer = window.setTimeout(() => setLeaving(false), LEAVING_MS);
    return () => window.clearTimeout(timer);
  }, [leaving]);
  if (leaving) return <Checking />;
  return (
    <JoinMessage>
      <EmptyState heading="h1" title={join.already} action={<Button variant="solid" onClick={() => navigate(savedReturn() ?? HOME, { replace: true })}>{join.enter}</Button>}>
        {(state as { plugin?: boolean } | null)?.plugin && join.plugin}
      </EmptyState>
    </JoinMessage>
  );
}

/** In front of the sign-in and the sign-up: they are for people who are not signed in yet. */
export default function JoinGate({ children }: { children: React.ReactNode }) {
  const location = useLocation();
  const { isLoaded, isSignedIn } = useUser();
  // Signed in on this page, rather than before coming.
  const before = useRef<boolean>();
  if (isLoaded && before.current === undefined) before.current = Boolean(isSignedIn);
  const { destination, replace } = pluginConsentReturn(location);
  if (replace) return <Navigate to={{ pathname: location.pathname, ...replace }} state={{ plugin: true }} replace />;
  if (!isLoaded) return <Checking />;
  if (!isSignedIn) return <>{children}</>;
  if (destination) return <ResumeConsent destination={destination} />;
  const asked = before.current && location.pathname.startsWith(SIGN_IN) ? askedReturn(location) : null;
  return asked ? <Navigate to={asked} replace /> : <AlreadyIn arrived={!before.current} />;
}
