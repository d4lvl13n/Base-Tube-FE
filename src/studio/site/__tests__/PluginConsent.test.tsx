import React from 'react';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom';
import SubscriptionCheckoutReturn from '../../../components/common/SubscriptionCheckoutReturn';
import { rememberSubscriptionCheckout, subscriptionCheckoutReturn } from '../../../utils/subscriptionCheckoutReturn';
import JoinGate from '../join/JoinGate';
import SignInPage from '../join/SignInPage';
import SignUpPage from '../join/SignUpPage';

let mockSignedIn = false;
let mockLoaded = true;
const mockRedirect = jest.fn();
const mockActivate = jest.fn();
const mockSocial = jest.fn();
jest.mock('../../../contexts/AuthContext', () => ({ useAuth: () => ({ isAuthenticated: false, user: null }) }));
jest.mock('../../../components/common/WalletWrapper/ConnectWalletButton', () => ({ __esModule: true, default: () => <button type="button">Wallet</button> }));
jest.mock('@clerk/clerk-react', () => ({
  SignedIn: ({ children }: React.PropsWithChildren) => mockSignedIn ? children : null,
  SignedOut: ({ children }: React.PropsWithChildren) => mockSignedIn ? null : children,
  useClerk: () => ({ redirectWithAuth: mockRedirect }),
  useUser: () => ({ isSignedIn: mockSignedIn, isLoaded: mockLoaded }),
  useSignIn: () => ({ signIn: {} }),
  useSignUp: () => ({
    isLoaded: true, setActive: mockActivate,
    signUp: {
      authenticateWithRedirect: mockSocial,
      create: async () => ({ status: 'complete', createdSessionId: 'session' }),
    },
  }),
  SignIn: ({ signUpUrl, forceRedirectUrl, signUpForceRedirectUrl }: any) =>
    <a href={signUpUrl} data-done={forceRedirectUrl} data-new={signUpForceRedirectUrl}>Sign up</a>,
  SignUp: ({ signInUrl, forceRedirectUrl, signInForceRedirectUrl }: any) =>
    <a href={signInUrl} data-done={forceRedirectUrl} data-existing={signInForceRedirectUrl}>Resume</a>,
}));

const query = {
  client_id: 'cCk2fSnPA45nF1um', code_challenge_method: 'S256', code_challenge: 'A'.repeat(43),
  redirect_uri: 'https://chatgpt.com/connector_platform_oauth_redirect', resource: 'https://api.base.tube/mcp',
  response_type: 'code', scope: 'audits:read audits:write', state: 'reserved+%&/?=,', nonce: 'one+two/three',
};
const base = 'https://accounts.base.tube/oauth-consent';
const target = base + '?' + new URLSearchParams(query);
const redirect = (url = target) => '?' + new URLSearchParams({ redirect_url: url });
function Location() {
  const { search, hash } = useLocation();
  return <output data-testid="url">{search + hash}</output>;
}
function visit(path: string) {
  return render(<React.StrictMode><MemoryRouter initialEntries={[path]}>
    <Location />
    <SubscriptionCheckoutReturn>
      <Routes>
        <Route path="/sign-in/*" element={<JoinGate><SignInPage /></JoinGate>} />
        <Route path="/sign-up/*" element={<JoinGate><SignUpPage /></JoinGate>} />
        <Route path="/ai-thumbnails/pricing" element={<p>Pricing</p>} />
      </Routes>
    </SubscriptionCheckoutReturn>
  </MemoryRouter></React.StrictMode>);
}

beforeEach(() => {
  jest.clearAllMocks();
  sessionStorage.clear();
  mockSignedIn = false;
  mockLoaded = true;
  mockRedirect.mockResolvedValue(undefined);
  window.matchMedia = jest.fn(() => ({ matches: false, addListener: jest.fn(), removeListener: jest.fn() })) as any;
});

it.each(['/sign-in', '/sign-up'])('resumes one validated consent for an existing Clerk session on %s', path => {
  mockSignedIn = true;
  rememberSubscriptionCheckout();
  const original = subscriptionCheckoutReturn();
  expect(original).toBeTruthy();
  visit(path + redirect());
  expect(mockRedirect).toHaveBeenCalledTimes(1);
  expect(mockRedirect).toHaveBeenCalledWith(target);
  expect(screen.getByRole('link', { name: /Continue to Base.Tube consent/ })).toHaveAttribute('href', target);
  expect(subscriptionCheckoutReturn()).toBe(original);
});

it.each(['', redirect(target + '&resource=bad'), redirect('https://outside.example')])(
  'does not resume another destination for signed-in accounts (%#)', search => {
    mockSignedIn = true;
    visit('/sign-in' + search);
    expect(mockRedirect).not.toHaveBeenCalled();
    expect(screen.queryByRole('link')).toBeNull();
    expect(screen.getByText(/already signed in/i)).toBeVisible();
  },
);

it('does not exempt invalid consent from the checkout return', () => {
  rememberSubscriptionCheckout();
  visit('/sign-up' + redirect(target + '&state=other'));
  expect(screen.getByText('Pricing')).toBeInTheDocument();
});

it('returns existing and new users to the exact consent request on sign-in', () => {
  visit('/sign-in' + redirect());
  const link = screen.getByRole('link', { name: 'Sign up' });
  expect(link).toHaveAttribute('href', '/sign-up' + redirect());
  expect(link).toHaveAttribute('data-done', target);
  expect(link).toHaveAttribute('data-new', target);
});

it('accepts a read-only request without a nonce on a later sign-in step', () => {
  const request = new URL(target);
  request.searchParams.delete('nonce');
  request.searchParams.set('scope', 'audits:read');
  const next = request.toString();
  visit('/sign-in/factor-one#/?' + new URLSearchParams({ sign_in_force_redirect_url: next }));
  expect(screen.getByRole('link', { name: 'Sign up' })).toHaveAttribute('data-done', next);
});

it.each(['', '#/', '#/continue'])('preserves the Clerk callback across a provider transfer %s', part => {
  visit('/sign-up/sso-callback' + part + redirect());
  const link = screen.getByRole('link', { name: 'Resume' });
  expect(link).toHaveAttribute('data-existing', target);
  expect(link).toHaveAttribute('data-done', target);
  expect(link).toHaveAttribute('href', '/sign-in' + redirect());
});

it.each(['#/', '#/' + redirect(), '#/' + redirect() + '&ref=abc'])(
  'keeps the original signup form when Clerk mirrors the query in a hash (%#)', hash => {
    visit('/sign-up' + redirect() + hash);
    expect(screen.getByRole('link', { name: 'Sign in' })).toHaveAttribute('href', '/sign-in' + redirect());
    expect(screen.getByLabelText('Email address')).toBeInTheDocument();
  },
);

it('lets Clerk resume real steps even with a consent target', () => {
  visit('/sign-up' + redirect() + '#/?__clerk_status=verified');
  expect(screen.getByRole('link', { name: 'Resume' })).toHaveAttribute('data-done', target);
});

it('carries the exact consent through the actual callback URL given to Clerk for social signup', async () => {
  const { unmount } = visit('/sign-up' + redirect());
  fireEvent.click(screen.getByRole('button', { name: 'Discord' }));
  await waitFor(() => expect(mockSocial).toHaveBeenCalledWith({
    strategy: 'oauth_discord', redirectUrl: '/sign-up/sso-callback#/' + redirect(), redirectUrlComplete: target,
  }));
  unmount();
  visit(mockSocial.mock.calls[0][0].redirectUrl);
  expect(screen.getByRole('link', { name: 'Resume' })).toHaveAttribute('data-done', target);
});

it('returns from verified email signup to the same consent', async () => {
  visit('/sign-up' + redirect());
  expect(screen.getByRole('link', { name: 'Sign in' })).toHaveAttribute('href', '/sign-in' + redirect());
  fireEvent.change(screen.getByLabelText('Email address'), { target: { value: 'testing@example.invalid' } });
  fireEvent.change(screen.getByLabelText('Password'), { target: { value: 'test value' } });
  fireEvent.click(screen.getByRole('button', { name: 'Continue' }));
  await waitFor(() => expect(mockActivate).toHaveBeenCalledWith({ session: 'session', redirectUrl: target }));
});

it.each([
  target.replace('https://', 'http://'), target.replace('accounts.', 'accounts.base.tube@accounts.'),
  target.replace('base.tube/', 'base.tube.example/'), target.replace('/oauth-consent', '/other'),
  target.replace('accounts.', 'user:pass@accounts.'), target + '#elsewhere', target + '&state=duplicate',
  target + '&client_id=bad', target + '&code_challenge=bad', target + '&redirect_uri=bad',
  target + '&resource=bad', target + '&nonce=bad', target + '&scope=email',
  target + '&redirect_url=/other', target + '&access_token=bad', target + '&cl%69ent_id=bad',
  ...Object.keys(query).filter(k => k !== 'state' && k !== 'nonce').map(k =>
    base + '?' + new URLSearchParams({ ...query, [k]: 'bad' })),
])('never promotes an invalid request to an account switch or force redirect (%#)', url => {
  visit('/sign-in' + redirect(url));
  const link = screen.getByRole('link', { name: 'Sign up' });
  expect(link).toHaveAttribute('href', '/sign-up');
  expect(link).not.toHaveAttribute('data-done');
  expect(screen.getByTestId('url')).toBeEmptyDOMElement();
});

it.each(['&redirect_url=other', '&' + redirect().slice(1), '&sign_up_force_redirect_url=/other', '#/another?sign_in_force_redirect_url=/other'])(
  'clears competing destinations before Clerk sees them (%#)', suffix => {
    visit('/sign-in' + redirect() + '&ref=ordinary' + suffix);
    expect(screen.getByTestId('url').textContent).toBe('?ref=ordinary' + (suffix.startsWith('#') ? '#/another' : ''));
    expect(screen.getByRole('link', { name: 'Sign up' })).toHaveAttribute('href', '/sign-up');
  },
);

it.each(['', '?redirect_url=%2Fdiscover', redirect(target + '&state=duplicate')])(
  'keeps normal signup onboarding without a verified consent request (%#)', async search => {
    visit('/sign-up' + search);
    expect(screen.getByRole('link', { name: 'Sign in' })).toHaveAttribute('href', '/sign-in');
    fireEvent.click(screen.getByRole('button', { name: 'Google' }));
    await waitFor(() => expect(mockSocial).toHaveBeenCalledWith(expect.objectContaining({
      redirectUrl: '/sign-up/sso-callback', redirectUrlComplete: '/onboarding',
    })));
  },
);

const loopback = 'http://127.0.0.1:53682/callback/basetube';
const allScopes = 'audits:read audits:write projects:write studio:read studio:generate';
const consentUrl = (scope: string, callback: string) =>
  base + '?' + new URLSearchParams({ ...query, scope, redirect_uri: callback });

it.each([
  ['studio:read', query.redirect_uri],
  ['projects:write studio:read', query.redirect_uri],
  ['studio:read studio:generate', query.redirect_uri],
  [allScopes, loopback],
  ['studio:read', loopback],
])('keeps Studio consent through login, signup and session restore for %s at %s', (scopes, callback) => {
  const consent = consentUrl(scopes, callback);
  const suffix = redirect(consent);
  const login = visit('/sign-in' + suffix);
  const register = screen.getByRole('link', { name: 'Sign up' });
  expect(register).toHaveAttribute('href', '/sign-up' + suffix);
  expect(register).toHaveAttribute('data-done', consent);
  login.unmount();
  const signup = visit('/sign-up' + suffix + '#/' + suffix);
  expect(screen.getByRole('link', { name: 'Sign in' })).toHaveAttribute('href', '/sign-in' + suffix);
  signup.unmount();
  mockSignedIn = true;
  rememberSubscriptionCheckout();
  visit('/sign-in' + suffix);
  expect(mockRedirect).toHaveBeenCalledTimes(1);
  expect(mockRedirect).toHaveBeenCalledWith(consent);
  expect(screen.getByRole('link')).toHaveAttribute('href', consent);
});

it.each([
  loopback + '/extra', loopback + '?next=elsewhere', loopback + '#other',
  loopback.replace('127.0.0.1','localhost'), loopback.replace('53682','53683'),
  loopback.replace('127.0.0.1','127.0.0.1.example.org'), loopback.replace('basetube','other'),
])('does not open a similar but unregistered loopback URL (%#)', callback => {
  mockSignedIn = true;
  visit('/sign-in' + redirect(consentUrl(allScopes, callback)));
  expect(mockRedirect).not.toHaveBeenCalled();
  expect(screen.getByTestId('url')).toBeEmptyDOMElement();
  expect(screen.queryByRole('link')).toBeNull();
  expect(screen.getByText(/already signed in/i)).toBeVisible();
});

it('does not resume a consent with a different Studio permission', () => {
  mockSignedIn = true;
  visit('/sign-in' + redirect(consentUrl('studio:read studio:admin', loopback)));
  expect(mockRedirect).not.toHaveBeenCalled();
  expect(screen.getByTestId('url')).toBeEmptyDOMElement();
  expect(screen.queryByRole('link')).toBeNull();
});

it('shows a loading status until Clerk has resolved the session', () => {
  mockLoaded = false;
  visit('/sign-in' + redirect());
  expect(screen.getByText(/checking your session/i)).toBeVisible();
  expect(screen.queryByRole('link')).toBeNull();
  expect(mockRedirect).not.toHaveBeenCalled();
});

it('keeps a safe manual link if Clerk cannot resume automatically', async () => {
  mockSignedIn = true;
  mockRedirect.mockRejectedValueOnce(new Error('offline'));
  const consent = consentUrl(allScopes, loopback);
  visit('/sign-in' + redirect(consent));
  await waitFor(() => expect(mockRedirect).toHaveBeenCalledWith(consent));
  expect(screen.getByRole('link')).toHaveAttribute('href', consent);
});
