import React, { useEffect, useRef, useState } from 'react';
import { SignUp, useSignUp, useSignIn, useUser } from '@clerk/clerk-react';
import { Link, useLocation } from 'react-router-dom';
import { Eye, EyeOff } from 'lucide-react';

type Signup = NonNullable<ReturnType<typeof useSignUp>['signUp']>;
type Props = React.ComponentProps<typeof SignUp> & { social?: boolean; consentQuery?: string };

// A create can return a challenge which Clerk already prepared. Preparing again
// sends a second message and invalidates the first code. A placeholder
// verification with no strategy is not a challenge.
function pendingCode(signUp: Signup) {
  const challenge = signUp.verifications?.emailAddress;
  return signUp.status === 'missing_requirements' && challenge?.strategy === 'email_code'
    && (challenge.status === 'unverified' || challenge.status === null)
    && (!challenge.expireAt || challenge.expireAt.getTime() > Date.now());
}

/** Keep Clerk's built-in UI for OAuth continuations, transfers and invitations. */
export default function VerifiedEmailSignUp({ social = true, consentQuery = '', ...props }: Props) {
  const { pathname, search, hash } = useLocation();
  const { isSignedIn } = useUser();
  const { signIn } = useSignIn();
  const { isLoaded, signUp } = useSignUp();
  const path = props.path || '/ai-thumbnails/sign-up';
  const params = new URLSearchParams(search);
  const hasClerkState = (query: URLSearchParams) =>
    Array.from(query.keys()).some(key => key.startsWith('__clerk') || key === 'ticket');
  // Clerk can mirror the validated switch link into a root hash. Keep the
  // email form for that case, but never capture a real SSO step or invitation.
  const mirror = consentQuery && /^#\/(?:\?|$)/.test(hash) && !hasClerkState(new URLSearchParams(hash.slice(2)));
  const external = props.routing !== 'virtual' && (pathname.replace(/\/$/, '') !== path ||
    (hash.startsWith('#/') && !mirror) || hasClerkState(params));
  if (!isLoaded) return <p role="status" className="text-center text-zinc-300">Loading sign-up…</p>;
  if (external || isSignedIn || signIn?.firstFactorVerification?.status === 'transferable'
      || signUp.verifications?.externalAccount?.status === 'transferable') return <SignUp {...props} />;

  // Only Clerk receives this internal callback. The fragment survives the
  // trip back to the app without appearing in requests for the callback page.
  const callback = path + '/sso-callback' + (consentQuery ? '#/' + consentQuery : '');
  return <EmailForm social={social} callback={callback} signInPath={props.signInUrl || '/sign-in'}
    destination={props.forceRedirectUrl || '/onboarding'} />;
}

function EmailForm({ social, callback, signInPath, destination }: {
  social: boolean; callback: string; signInPath: string; destination: string;
}) {
  const { signUp, setActive } = useSignUp();
  const [email, setEmail] = useState(() => signUp?.emailAddress || '');
  const [verify, setVerify] = useState(() => Boolean(signUp && pendingCode(signUp)));
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const lock = useRef(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [remaining, setRemaining] = useState(0);
  const [changingEmail, setChangingEmail] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (!remaining) return;
    const timeout = setTimeout(() => setRemaining(previous => previous - 1), 1000);
    return () => clearTimeout(timeout);
  }, [remaining]);

  // Only a deliberate user action can create a sign-up, prepare or resend a code.
  // Never send from an effect, even when resuming an existing verification.
  async function run(action: () => Promise<void>) {
    if (lock.current) return;
    lock.current = true;
    setBusy(true);
    setError('');
    setMessage('');
    try {
      await action();
    } catch (failure) {
      const problem = (failure as { errors?: Array<{ longMessage?: string; message?: string }> })?.errors?.[0];
      setError(problem?.longMessage || problem?.message || 'Could not complete sign-up. Please try again.');
    } finally {
      lock.current = false;
      setBusy(false);
    }
  }

  if (!signUp || !setActive) return null;
  const finish = async (result: Signup) => {
    if (result.status !== 'complete' || !result.createdSessionId) {
      setError('Sign-up is incomplete. Check your details or sign in to continue.');
      return;
    }
    await setActive({ session: result.createdSessionId, redirectUrl: destination });
  };

  function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!signUp) return;
    const fields = new FormData(event.currentTarget);
    void run(async () => {
      if (verify) {
        const code = String(fields.get('code')).trim();
        await finish(await signUp.attemptEmailAddressVerification({ code }));
        return;
      }
      const emailAddress = String(fields.get('email')).trim();
      // An interrupted submit can leave a usable code in the active Clerk client.
      const result = !changingEmail && pendingCode(signUp) && signUp.emailAddress?.toLowerCase() === emailAddress.toLowerCase()
        ? signUp : await signUp.create({ emailAddress, password: String(fields.get('password')) });
      if (result.status === 'complete') return finish(result);
      if (!pendingCode(result)) {
        if (!result.unverifiedFields.includes('email_address')) {
          setError('Please sign in to continue with this email address.');
          return;
        }
        await result.prepareEmailAddressVerification({ strategy: 'email_code' });
      }
      setChangingEmail(false);
      setEmail(emailAddress);
      setRemaining(30);
      setVerify(true);
    });
  }

  const field = 'mt-2 block h-12 w-full rounded-xl border border-white/15 bg-[#18181b] px-3 text-base text-white placeholder:text-zinc-500 focus:border-orange-400 focus:outline-none';
  const link = 'font-medium text-orange-400 hover:text-orange-300 disabled:text-zinc-400';
  return (
    <section className="relative space-y-5 rounded-[22px] border border-white/10 bg-[#101015]/95 p-5 text-sm text-zinc-200 shadow-xl sm:p-7">
      <h2 className="text-xl font-bold tracking-tight text-white">{verify ? 'Check your email' : 'Create your account'}</h2>
      {!verify && social && (
        <>
          <div className="grid grid-cols-2 gap-3">
            {(['google', 'discord'] as const).map(provider => (
              <button key={provider} disabled={busy} type="button"
                onClick={() => void run(() => signUp.authenticateWithRedirect({
                  strategy: provider === 'google' ? 'oauth_google' : 'oauth_discord',
                  redirectUrl: callback, redirectUrlComplete: destination,
                }))}
                className="rounded-xl border border-white/15 bg-[#18181b] py-3 font-semibold capitalize hover:bg-zinc-800 disabled:opacity-50">
                {provider === 'google' ? 'Google' : 'Discord'}
              </button>
            ))}
          </div>
          <div className="flex items-center gap-3 text-xs text-zinc-400"><hr className="flex-1 border-white/10" />or use email<hr className="flex-1 border-white/10" /></div>
        </>
      )}
      <form className="space-y-4" onSubmit={submit} aria-busy={busy}>
        {verify ? <>
          <p>Enter the code sent to <strong className="break-all">{email}</strong>.</p>
          <label className="block">Verification code
            <input ref={inputRef} required autoComplete="one-time-code" inputMode="numeric" name="code" className={field} />
          </label>
        </> : <>
          <label className="block">Email address
            <input required type="email" name="email" defaultValue={email} autoComplete="email" className={field} />
          </label>
          <div className="relative">
            <label className="block">Password
              <input required name="password" autoComplete="new-password" type={showPassword ? 'text' : 'password'} className={field + ' pr-12'} />
            </label>
            <button type="button" className="absolute bottom-3.5 right-4" aria-label={showPassword ? 'Hide password' : 'Show password'} onClick={() => setShowPassword(!showPassword)}>
              {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
            </button>
          </div>
        </>}
        <div id="clerk-captcha" />
        {error && <p role="alert" className="text-red-300">{error}</p>}
        {message && <p role="status" className="text-emerald-300">{message}</p>}
        <button type="submit" disabled={busy} className="w-full rounded-full bg-[#fa7517] px-4 py-3 text-base font-semibold text-black hover:bg-orange-400 disabled:opacity-60">
          {busy ? 'Please wait…' : verify ? 'Verify email' : 'Continue'}
        </button>
      </form>
      {verify && <div className="flex flex-wrap justify-between gap-2">
        <button type="button" disabled={busy || remaining > 0} className={link} onClick={() => void run(async () => {
          await signUp.prepareEmailAddressVerification({ strategy: 'email_code' });
          if (inputRef.current) inputRef.current.value = '';
          setRemaining(30);
          setMessage('A new code is on its way. Use the most recent one.');
        })}>{remaining ? 'Resend in ' + remaining + 's' : 'Resend code'}</button>
        <button type="button" disabled={busy} className={link} onClick={() => { setChangingEmail(true); setVerify(false); setError(''); setMessage(''); }}>Change email</button>
      </div>}
      <p className="text-center text-zinc-400">Already have an account? <Link to={signInPath} className={link}>Sign in</Link></p>
    </section>
  );
}
