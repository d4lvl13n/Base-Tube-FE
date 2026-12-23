import React, { StrictMode } from 'react';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom';
import { onboardingApi } from '../../../api/onboarding';
import { getPendingReferralCode, storePendingReferralCode } from '../../../utils/referralAttribution';
import { join } from '../../copy/join';
import { profile } from '../../copy/profile';
import JoinGate from '../join/JoinGate';
import { ownAddress, savedReturn, signInFrom } from '../join/returnTo';
import SignInPage from '../join/SignInPage';
import UsernamePage from '../join/UsernamePage';
import WelcomePage from '../join/WelcomePage';

let mockClerk = { isLoaded: true, isSignedIn: false };
let mockWallet: { isAuthenticated: boolean; user: object | null; setUser: jest.Mock } = { isAuthenticated: false, user: null, setUser: jest.fn() };
const mockApply = jest.fn();
jest.mock('@clerk/clerk-react', () => ({
  useUser: () => mockClerk,
  useClerk: () => ({ redirectWithAuth: jest.fn() }),
  SignIn: ({ fallbackRedirectUrl, signUpFallbackRedirectUrl }: any) => <section aria-label="Clerk" data-back={fallbackRedirectUrl} data-new={signUpFallbackRedirectUrl} />,
}));
jest.mock('../../../contexts/AuthContext', () => ({ useAuth: () => mockWallet }));
jest.mock('../../../components/common/WalletWrapper/ConnectWalletButton', () => ({ __esModule: true, default: () => <button type="button">Wallet</button> }));
jest.mock('../../../hooks/useProfileData', () => ({ useApplyReferralCode: () => ({ mutateAsync: mockApply }) }));
jest.mock('../../../hooks/useHomeData', () => ({ useFeaturedVideos: () => ({ data: [] }) }));
jest.mock('../../../api/onboarding', () => ({ onboardingApi: { updateUsername: jest.fn(), completeOnboarding: jest.fn() } }));
jest.mock('../../profile/account/UsernameField', () => ({
  UsernameField: ({ value, error, onChange }: any) => <><input aria-label="Username" value={value} onChange={(event) => onChange(event.target.value)} />{error && <p role="alert">{error}</p>}</>,
}));

const Where = () => { const { pathname, search } = useLocation(); return <output>{pathname + search}</output>; };
const visit = (address: string | { pathname: string; state: unknown }) => render(
  <StrictMode><MemoryRouter initialEntries={[address]}>
    <Routes>
      <Route path="/sign-in/*" element={<JoinGate><SignInPage /></JoinGate>} />
      <Route path="/onboarding" element={<WelcomePage />} />
      <Route path="/onboarding/web3" element={<UsernamePage />} />
      <Route path="*" element={<Where />} />
    </Routes>
  </MemoryRouter></StrictMode>,
);
const clerk = () => screen.getByRole('region', { name: 'Clerk' });

beforeEach(() => {
  localStorage.clear();
  sessionStorage.clear();
  jest.clearAllMocks();
  mockClerk = { isLoaded: true, isSignedIn: false };
  mockWallet = { isAuthenticated: false, user: null, setUser: jest.fn() };
});

describe('the page to go back to', () => {
  it.each(['https://evil.example/video/1', '//evil.example', '/\\evil.example', 'javascript:alert(1)', '/sign-in', '/sign-up/verify', '/onboarding/web3', ''])('is never another site nor the way in itself (%s)', (target) => {
    expect(ownAddress(target)).toBeNull();
  });
  it('is any page of this site, with what its address says', () => {
    expect(ownAddress('/search?query=a%20b#top')).toBe('/search?query=a%20b#top');
    expect(ownAddress(`${window.location.origin}/video/4`)).toBe('/video/4');
  });
  it('is carried by the sign-in link of the menu, but not from the home page', () => {
    expect(signInFrom({ pathname: '/video/4', search: '?t=3' })).toBe('/sign-in?redirect_url=%2Fvideo%2F4%3Ft%3D3');
    expect(signInFrom({ pathname: '/', search: '' })).toBe('/sign-in');
    expect(signInFrom({ pathname: '/sign-up', search: '' })).toBe('/sign-in');
  });

  it('is given to the form, and kept for its later steps', () => {
    const { unmount } = visit('/sign-in?redirect_url=%2Fvideo%2F4');
    expect(clerk()).toHaveAttribute('data-back', '/video/4');
    expect(clerk()).toHaveAttribute('data-new', '/onboarding');
    unmount();
    visit('/sign-in/sso-callback');
    expect(clerk()).toHaveAttribute('data-back', '/video/4');
  });
  it('comes from a page that needed an account', () => {
    visit({ pathname: '/sign-in', state: { from: { pathname: '/subscribed', search: '', hash: '' } } });
    expect(clerk()).toHaveAttribute('data-back', '/subscribed');
  });
  it('is forgotten when the sign-in is opened from nowhere', () => {
    sessionStorage.setItem('site_return_to', '/video/4');
    visit('/sign-in');
    expect(clerk()).toHaveAttribute('data-back', '/');
    expect(savedReturn()).toBeNull();
  });
  it('opens at once for a person signed in before', () => {
    mockClerk.isSignedIn = true;
    visit('/sign-in?redirect_url=%2Fvideo%2F4');
    expect(screen.getByText('/video/4')).toBeInTheDocument();
  });
});

describe('a wallet', () => {
  it('goes back to the page it came from', () => {
    mockWallet = { ...mockWallet, isAuthenticated: true, user: { id: 1, onboarding_status: 'COMPLETED' } };
    visit('/sign-in?redirect_url=%2Fvideo%2F4');
    expect(screen.getByText('/video/4')).toBeInTheDocument();
  });
  it('chooses a username first when it is new, then goes back', async () => {
    mockWallet = { ...mockWallet, isAuthenticated: true, user: { id: 1, username: '0x_12', onboarding_status: 'PENDING' } };
    (onboardingApi.completeOnboarding as jest.Mock).mockResolvedValue({ user: { id: 1, username: 'mia', onboarding_status: 'COMPLETED' } });
    visit('/sign-in?redirect_url=%2Fvideo%2F4');
    fireEvent.change(screen.getByRole('textbox', { name: 'Username' }), { target: { value: 'mia' } });
    fireEvent.click(screen.getByRole('button', { name: join.username.save }));
    expect(await screen.findByText('/video/4')).toBeInTheDocument();
    expect(onboardingApi.updateUsername).toHaveBeenCalledWith('mia');
    expect(mockWallet.setUser).toHaveBeenCalledWith(expect.objectContaining({ username: 'mia' }));
    expect(savedReturn()).toBeNull();
  });
  it('is told what is wrong with a username, and nothing is saved', async () => {
    mockWallet = { ...mockWallet, isAuthenticated: true, user: { id: 1, username: '0x_12', onboarding_status: 'PENDING' } };
    (onboardingApi.updateUsername as jest.Mock).mockRejectedValue({ response: { status: 409 } });
    visit('/onboarding/web3');
    const write = (name: string) => { fireEvent.change(screen.getByRole('textbox', { name: 'Username' }), { target: { value: name } }); fireEvent.click(screen.getByRole('button', { name: join.username.save })); };
    write('a!');
    expect(screen.getByRole('alert')).toHaveTextContent(profile.account.usernameLength);
    expect(onboardingApi.updateUsername).not.toHaveBeenCalled();
    write('taken');
    await waitFor(() => expect(screen.getByRole('alert')).toHaveTextContent(profile.account.usernameTaken));
    expect(onboardingApi.completeOnboarding).not.toHaveBeenCalled();
  });
});

describe('a new account', () => {
  beforeEach(() => { mockClerk.isSignedIn = true; });

  it('chooses what to do first when it came from nowhere', () => {
    visit('/onboarding');
    expect(screen.getByRole('link', { name: join.welcome.watch })).toHaveAttribute('href', '/');
    expect(screen.getByRole('link', { name: join.welcome.publish })).toHaveAttribute('href', '/creator-hub/uploads');
  });
  it('goes back to the page it came from once its invitation is sent, one time', async () => {
    let done: () => void = () => undefined;
    mockApply.mockReturnValue(new Promise<void>((resolve) => { done = resolve; }));
    storePendingReferralCode('FRIEND');
    sessionStorage.setItem('site_return_to', '/video/4');
    visit('/onboarding');
    expect(screen.queryByText('/video/4')).not.toBeInTheDocument();
    await act(async () => { done(); });
    expect(await screen.findByText('/video/4')).toBeInTheDocument();
    expect(mockApply).toHaveBeenCalledTimes(1);
    expect(mockApply).toHaveBeenCalledWith('FRIEND');
    expect(getPendingReferralCode()).toBeNull();
  });
  it.each([['Referral code already applied', null], ['Self-referral is not allowed', null], ['Network Error', 'FRIEND']])('keeps an invitation only when it can still be taken (%s)', async (message, kept) => {
    mockApply.mockRejectedValue(new Error(message));
    storePendingReferralCode('FRIEND');
    visit('/onboarding');
    await waitFor(() => expect(mockApply).toHaveBeenCalledTimes(1));
    await waitFor(() => expect(getPendingReferralCode()).toBe(kept));
  });
  it('does not wait for ever for the invitation', () => {
    jest.useFakeTimers();
    mockApply.mockReturnValue(new Promise(() => undefined));
    storePendingReferralCode('FRIEND');
    sessionStorage.setItem('site_return_to', '/video/4');
    visit('/onboarding');
    act(() => { jest.advanceTimersByTime(4100); });
    expect(screen.getByText('/video/4')).toBeInTheDocument();
    jest.useRealTimers();
  });
});
