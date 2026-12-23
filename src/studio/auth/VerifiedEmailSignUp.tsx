import React, { useEffect, useRef, useState } from 'react';
import { SignUp, useSignUp, useSignIn, useUser } from '@clerk/clerk-react';
import { Link, useLocation } from 'react-router-dom';
import { Eye, EyeOff } from 'lucide-react';
import { auth } from '../copy/auth';
import { Button, Field, IconButton, Input } from '../ui';
import { FormSkeleton } from './FormSkeleton';
import { OrLine } from './OrLine';

const words = auth.signUpForm;
/** Seconds before another code can be asked. */
const RESEND_AFTER = 30;
const PROVIDERS = [{ name: words.google, strategy: 'oauth_google' }, { name: words.discord, strategy: 'oauth_discord' }] as const;

type Signup = NonNullable<ReturnType<typeof useSignUp>['signUp']>;
type Props = React.ComponentProps<typeof SignUp> & { social?: boolean; consentQuery?: string; /** Off where the page has its own link to the sign-in. */ withSwitch?: boolean };

// A create can return a challenge which Clerk already prepared. Preparing again
// sends a second message and invalidates the first code. A placeholder
// verification with no strategy is not a challenge.
function pendingCode(signUp: Signup) {
  const challenge = signUp.verifications?.emailAddress;
  return signUp.status === 'missing_requirements' && challenge?.strategy === 'email_code'
    && (challenge.status === 'unverified' || challenge.status === null)
    && (!challenge.expireAt || challenge.expireAt.getTime() > Date.now());
}

/** The email is verified and Clerk still wants a username: a setting of each Clerk instance. */
const needsUsername = (signUp: Signup) =>
  signUp.status === 'missing_requirements' && signUp.missingFields.includes('username') && !signUp.unverifiedFields.includes('email_address');

type Step = 'start' | 'code' | 'username';
/** Where an interrupted sign-up goes on. */
const stepOf = (signUp: Signup | undefined): Step => {
  if (!signUp) return 'start';
  if (pendingCode(signUp)) return 'code';
  return needsUsername(signUp) ? 'username' : 'start';
};

/** Keep Clerk's built-in UI for OAuth continuations, transfers and invitations. */
export default function VerifiedEmailSignUp({ social = true, consentQuery = '', withSwitch = true, ...props }: Props) {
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
  if (!isLoaded) return <FormSkeleton withSocialButtons={social} />;
  if (external || isSignedIn || signIn?.firstFactorVerification?.status === 'transferable'
      || signUp.verifications?.externalAccount?.status === 'transferable') return <SignUp {...props} />;

  // Only Clerk receives this internal callback. The fragment survives the
  // trip back to the app without appearing in requests for the callback page.
  const callback = path + '/sso-callback' + (consentQuery ? '#/' + consentQuery : '');
  return <EmailForm social={social} withSwitch={withSwitch} callback={callback} signInPath={props.signInUrl || '/sign-in'}
    destination={props.forceRedirectUrl || '/onboarding'} />;
}

function EmailForm({ social, withSwitch, callback, signInPath, destination }: {
  social: boolean; withSwitch: boolean; callback: string; signInPath: string; destination: string;
}) {
  const { signUp, setActive } = useSignUp();
  const [email, setEmail] = useState(() => signUp?.emailAddress || '');
  const [step, setStep] = useState(() => stepOf(signUp));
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
    const timeout = window.setTimeout(() => setRemaining(previous => previous - 1), 1000);
    return () => window.clearTimeout(timeout);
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
      setError(problem?.longMessage || problem?.message || words.failed);
    } finally {
      lock.current = false;
      setBusy(false);
    }
  }

  if (!signUp || !setActive) return null;
  const finish = async (result: Signup) => {
    if (needsUsername(result)) {
      setStep('username');
      return;
    }
    if (result.status !== 'complete' || !result.createdSessionId) {
      setError(words.incomplete);
      return;
    }
    await setActive({ session: result.createdSessionId, redirectUrl: destination });
  };

  function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!signUp) return;
    const fields = new FormData(event.currentTarget);
    void run(async () => {
      if (step === 'code') {
        const code = String(fields.get('code')).trim();
        await finish(await signUp.attemptEmailAddressVerification({ code }));
        return;
      }
      if (step === 'username') {
        await finish(await signUp.update({ username: String(fields.get('username')).trim() }));
        return;
      }
      const emailAddress = String(fields.get('email')).trim();
      // An interrupted submit can leave a usable code in the active Clerk client.
      const result = !changingEmail && pendingCode(signUp) && signUp.emailAddress?.toLowerCase() === emailAddress.toLowerCase()
        ? signUp : await signUp.create({ emailAddress, password: String(fields.get('password')) });
      if (result.status === 'complete') return finish(result);
      if (!pendingCode(result)) {
        if (!result.unverifiedFields.includes('email_address')) {
          setError(words.signInInstead);
          return;
        }
        await result.prepareEmailAddressVerification({ strategy: 'email_code' });
      }
      setChangingEmail(false);
      setEmail(emailAddress);
      setRemaining(RESEND_AFTER);
      setStep('code');
    });
  }

  const title = { start: undefined, code: words.checkEmail, username: words.chooseUsername }[step];
  const action = { start: words.next, code: words.verify, username: words.saveUsername }[step];

  return (
    <section className="space-y-5 text-ui-sm text-st-fg-2">
      {title && <h2 className="text-title font-semibold text-st-fg">{title}</h2>}
      {step === 'start' && social && (
        <>
          <div className="grid grid-cols-2 gap-2">
            {PROVIDERS.map(({ name, strategy }) => (
              <Button key={strategy} disabled={busy} className="h-10" onClick={() => void run(() => signUp.authenticateWithRedirect({ strategy, redirectUrl: callback, redirectUrlComplete: destination }))}>
                {name}
              </Button>
            ))}
          </div>
          <OrLine />
        </>
      )}
      <form className="space-y-4" onSubmit={submit} aria-busy={busy}>
        {step === 'code' && (
          <>
            <p>{words.codeSentTo} <strong className="break-all font-medium text-st-fg">{email}</strong></p>
            <Field label={words.code}><Input ref={inputRef} required autoComplete="one-time-code" inputMode="numeric" name="code" className="h-10" /></Field>
          </>
        )}
        {step === 'username' && (
          <Field label={words.username} error={error}><Input required autoFocus name="username" autoComplete="username" autoCapitalize="none" autoCorrect="off" spellCheck={false} className="h-10" /></Field>
        )}
        {step === 'start' && (
          <>
            <Field label={words.email}><Input required type="email" name="email" defaultValue={email} autoComplete="email" className="h-10" /></Field>
            <div className="relative">
              <Field label={words.password}><Input required name="password" autoComplete="new-password" type={showPassword ? 'text' : 'password'} className="h-10 pr-12" /></Field>
              <IconButton label={showPassword ? words.hidePassword : words.showPassword} className="absolute bottom-0 right-0 h-10" onClick={() => setShowPassword(!showPassword)}>
                {showPassword ? <EyeOff aria-hidden="true" /> : <Eye aria-hidden="true" />}
              </IconButton>
            </div>
          </>
        )}
        <div id="clerk-captcha" />
        {error && step !== 'username' && <p role="alert" className="text-st-danger-fg">{error}</p>}
        {message && <p role="status" className="text-st-success-fg">{message}</p>}
        <Button type="submit" variant="solid" block loading={busy} className="h-10">{action}</Button>
      </form>
      {step !== 'start' && (
        <div className="flex flex-wrap justify-between gap-2">
          {step === 'code' && <Button variant="ghost" size="sm" className="-ml-2.5" disabled={busy || remaining > 0} onClick={() => void run(async () => {
            await signUp.prepareEmailAddressVerification({ strategy: 'email_code' });
            if (inputRef.current) inputRef.current.value = '';
            setRemaining(RESEND_AFTER);
            setMessage(words.resent);
          })}>{remaining ? words.resendIn(remaining) : words.resend}</Button>}
          <Button variant="ghost" size="sm" className="-mr-2.5 ml-auto" disabled={busy} onClick={() => { setChangingEmail(true); setStep('start'); setError(''); setMessage(''); }}>{words.changeEmail}</Button>
        </div>
      )}
      {withSwitch && (
        <p className="text-center">
          {auth.toSignIn.question} <Link to={signInPath} className="rounded font-medium text-st-fg underline underline-offset-2 coarse:inline-block coarse:py-3">{auth.toSignIn.link}</Link>
        </p>
      )}
    </section>
  );
}
