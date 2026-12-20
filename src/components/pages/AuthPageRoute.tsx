import React, { useEffect, useRef } from 'react';
import { useClerk, useUser } from '@clerk/clerk-react';
import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import Loader from '../common/Loader';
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
  const navigate = useNavigate();
  const { isLoaded, isSignedIn } = useUser();
  const { destination, replace } = pluginConsentReturn(location);
  if (replace) return <Navigate to={{ pathname: location.pathname, ...replace }} replace />;
  if (!isLoaded) return <Loader fullPage label="Checking your session…" />;
  if (!isSignedIn) return <>{children}</>;
  if (destination) return <ResumeConsent destination={destination} />;

  // A stale tab or a rejected return must never be treated as authorization.
  return (
    <main className="flex min-h-screen items-center justify-center bg-[#09090B] p-6 text-white">
      <section className="max-w-md rounded-2xl border border-zinc-800 bg-zinc-900 p-8">
        <h1 className="text-2xl font-semibold">You’re already signed in to Base.Tube</h1>
        <p className="mt-4 text-zinc-300">
          Connecting a plugin? Return to ChatGPT or Codex and start the connection again.
        </p>
        <button type="button" className="mt-6 font-semibold text-orange-400 underline"
          onClick={() => navigate('/', { replace: true })}>
          Go to Base.Tube
        </button>
      </section>
    </main>
  );
}
