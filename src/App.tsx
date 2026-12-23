import React, { lazy, Suspense } from 'react';
import { Routes, Route, Navigate, Outlet, useLocation } from 'react-router-dom';
import { SignedOut, RedirectToSignIn } from '@clerk/clerk-react';
import { ToastContainer } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';
import Header from './components/common/Header';
import ProtectedRoute from './components/pages/ProtectedRoute';
import PageLoading from './studio/shell/PageLoading';
import AuthPageRoute from './components/pages/AuthPageRoute';
import ErrorBoundary from './components/common/ErrorBoundary';
import AccountBlockedNotice from './components/common/AccountBlockedNotice';
import Loader from './components/common/Loader';
import ReferralAttributionBridge from './components/common/ReferralAttributionBridge';
import CryptoResumeBridge from './components/common/CryptoResumeBridge';
import StudioFunnelBridge from './components/common/StudioFunnelBridge';
import SubscriptionCheckoutReturn from './components/common/SubscriptionCheckoutReturn';
import { ReactQueryDevtools } from '@tanstack/react-query-devtools';
import { WalletFeature } from './contexts/wallet/WalletFeature';
import { loadVideoPage, loadChannelPage } from './routes/publicRouteLoaders';
import { VideoProvider } from './contexts/VideoContext';
import { ConfigProvider } from './contexts/ConfigContext';
import './styles/prosemirror.css';
import MiniPlayer from './components/common/Video/MiniPlayer/MiniPlayer';
import DescriptionDock from './components/common/Video/DescriptionDock/DescriptionDock';
import { TermsPage, PrivacyPage, RefundPage } from './pages/legal/LegalStubs';
import { PassTermsOfSalePage, CreatorPassTermsPage } from './pages/legal/PassLegalPages';
import LandingMoved from './components/pages/ThumbnailLanding/LandingMoved';
import { UploadQueueProvider } from './contexts/UploadQueueContext';

const HubFrame = lazy(() => import('./studio/hub/HubFrame'));
const SystemHealth = lazy(() => import('./health/SystemHealth').then(module => ({ default: module.SystemHealth })));
const HubPassesPage = lazy(() => import('./studio/hub/passes/PassesPage'));
const HubPassPage = lazy(() => import('./studio/hub/passes/PassPage'));
const BusinessOverviewPage = lazy(() => import('./studio/hub/business/OverviewPage'));
const BusinessCustomersPage = lazy(() => import('./studio/hub/business/CustomersPage'));
const BusinessCustomerPage = lazy(() => import('./studio/hub/business/CustomerPage'));
const BusinessSourcesPage = lazy(() => import('./studio/hub/business/SourcesPage'));
const BusinessPayoutsPage = lazy(() => import('./studio/hub/business/PayoutsPage'));
const BusinessHelpPage = lazy(() => import('./studio/hub/business/HelpPage'));
const HubApiKeysPage = lazy(() => import('./studio/hub/api/ApiKeysPage'));
const AIThumbnailsSignInPage = lazy(() => import('./components/pages/CTREngine/auth/AIThumbnailsAuthPage').then(module => ({ default: module.AIThumbnailsSignInPage })));
const AIThumbnailsSignUpPage = lazy(() => import('./components/pages/CTREngine/auth/AIThumbnailsAuthPage').then(module => ({ default: module.AIThumbnailsSignUpPage })));
const AIThumbnailsAuthContinue = lazy(() => import('./components/pages/CTREngine/auth/AIThumbnailsAuthContinue'));

// Route pages load only when visited, keeping account screens small on slow connections.
const V2HomePage = lazy(() => import('./components/pages/V2HomePage'));
const SingleVideo = lazy(loadVideoPage);
const DiscoveryPage = lazy(() => import('./components/pages/DiscoveryPage/index'));
const SearchPage = lazy(() => import('./components/pages/SearchPage'));
const SubscribedChannelPage = lazy(() => import('./components/pages/SubscribedChannelPage/index'));
const NFTMarketplace = lazy(() => import('./components/pages/NFTMarketplace'));
const SignInPage = lazy(() => import('./components/pages/SignInPage'));
const SignUpPage = lazy(() => import('./components/pages/SignUpPage'));
const ChannelPage = lazy(() => import('./components/pages/ChannelPage'));
const ChannelDetailPage = lazy(loadChannelPage);
const HubCreateChannelPage = lazy(() => import('./studio/hub/channels/CreateChannelPage'));
const ProfileFrame = lazy(() => import('./studio/profile/ProfileFrame'));
const ProfilePage = lazy(() => import('./studio/profile/account/ProfilePage'));
const ProfilePassesPage = lazy(() => import('./studio/profile/passes/MyPassesPage'));
const ProfileHistoryPage = lazy(() => import('./studio/profile/HistoryPage'));
const ProfilePointsPage = lazy(() => import('./studio/profile/points/PointsPage'));
const ProfileInvitePage = lazy(() => import('./studio/profile/invite/InvitePage'));
const ProfileSecurityPage = lazy(() => import('./studio/profile/SecurityPage'));
const HubDashboardPage = lazy(() => import('./studio/hub/dashboard/DashboardPage'));
const HubUploadsPage = lazy(() => import('./studio/hub/uploads/UploadsPage'));
const HubAnalyticsPage = lazy(() => import('./studio/hub/analytics/AnalyticsPage'));
const HubVideosPage = lazy(() => import('./studio/hub/videos/VideosPage'));
const HubChannelSettingsPage = lazy(() => import('./studio/hub/channels/ChannelSettingsPage'));
const HubChannelsPage = lazy(() => import('./studio/hub/channels/ChannelsPage'));
const OnboardingModal = lazy(() => import('./components/pages/OnboardingModal'));
const SignInWeb3 = lazy(() => import('./components/pages/SignInWeb3'));
const OnboardingWeb3 = lazy(() => import('./components/pages/OnboardingWeb3'));
const HubSimulatorPage = lazy(() => import('./studio/hub/monetization/SimulatorPage'));
const HubMonetizationPage = lazy(() => import('./studio/hub/monetization/MonetizationPage'));
const Leaderboard = lazy(() => import('./components/pages/Leaderboard/Index'));
const EmbedVideo = lazy(() => import('./components/pages/EmbedVideo'));
const FAQPage = lazy(() => import('./pages/FAQ/index'));
const MomentNFTsPage = lazy(() => import('./pages/FAQ/MomentNFTs'));
const MomentNFTMintPage = lazy(() => import('./pages/MomentNFTMint'));
const PassDetailsPage = lazy(() => import('./pages/PassDetailsPage'));
const CheckoutSuccessPage = lazy(() => import('./pages/CheckoutSuccessPage'));
const CreditsSuccessPage = lazy(() => import('./components/pages/CTREngine/CreditsSuccessPage'));
const WatchPassPage = lazy(() => import('./pages/WatchPassPage'));
const YouTubeReturnPage = lazy(() => import('./studio/hub/passes/create/YouTubeReturnPage'));
const LandingPage = lazy(() => import('./components/pages/landingPage'));
const StudioFrame = lazy(() => import('./studio/shell/StudioShell'));
const StudioNotFound = lazy(() => import('./studio/NotFound'));
const AuditHistoryPage = lazy(() => import('./components/pages/CTREngine/AuditHistoryPage'));
const CTRAuditPage = lazy(() => import('./components/pages/CTREngine/AuditPage'));
const CTRChannelAuditPage = lazy(() => import('./components/pages/CTREngine/ChannelAuditPage'));
const CTRGeneratePage = lazy(() => import('./components/pages/CTREngine/GeneratePage'));
const CTRSettingsPage = lazy(() => import('./components/pages/CTREngine/SettingsPage'));
const CTRGalleryPage = lazy(() => import('./components/pages/CTREngine/GalleryPage'));

// Lazy-loaded components
const HubGalleryPage = lazy(() => import('./studio/hub/gallery/GalleryPage'));
const HubCreatePassPage = lazy(() => import('./studio/hub/passes/create/CreatePassPage'));
const StudioProjectsPage = lazy(() => import('./components/pages/CTREngine/StudioProjectsPage'));
const StudioProjectPage = lazy(() => import('./components/pages/CTREngine/StudioProjectPage'));
const StudioProfilesPage = lazy(() => import('./components/pages/CTREngine/StudioProfilesPage'));
const StudioCompositionPage = lazy(() => import('./components/pages/CTREngine/StudioCompositionPage'));
const StudioBatchReview = lazy(() => import('./components/pages/CTREngine/StudioBatchReview'));
const AIThumbnailsPricingPage = lazy(() => import('./components/pages/CTREngine/PricingPage'));
const AIThumbnailsBillingSuccessPage = lazy(() => import('./components/pages/CTREngine/BillingSuccessPage'));

// Add a simpler layout for monitoring
const MonitoringLayout: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <div className="min-h-screen bg-[#09090B]">
    <Header className="sticky top-0 z-50" />
    {children}
  </div>
);

const AuthRouteAliasRedirect: React.FC<{ to: string }> = ({ to }) => {
  const location = useLocation();
  return <Navigate to={`${to}${location.search}`} replace />;
};

/** The Studio's frame loads before its pages: its own dark surface stands in, with nothing on it to flicker. */
const studioPage = (page: React.ReactElement) => (
  <Suspense fallback={<div role="status" aria-label="Loading" className="min-h-screen bg-st-shell" />}>
    {page}
  </Suspense>
);

/** `/ai-thumbnails/studio/*` was the first name of the projects routes; keep old links working. */
const StudioRouteRedirect: React.FC = () => {
  const location = useLocation();
  return <Navigate to={`${location.pathname.replace(/^\/ai-thumbnails\/studio/, '/ai-thumbnails/projects')}${location.search}`} state={location.state} replace />;
};

const isInternalMonitoringEnabled = process.env.REACT_APP_ENABLE_INTERNAL_MONITORING === 'true';

function App() {
  return (
    <ErrorBoundary>
        <ConfigProvider>
          <VideoProvider>
              <UploadQueueProvider>
              <div className="min-h-screen bg-black">
                <ReferralAttributionBridge />
                <CryptoResumeBridge />
                {/* AI Thumbnails account gate and welcome credits: above the routes, so sign-in never unmounts them. */}
                <StudioFunnelBridge />
                <Suspense fallback={<Loader fullPage label="Loading your workspace…" />}>
                <SubscriptionCheckoutReturn>
                <Routes>
                  {/* Public routes that don't need channel context */}
                  <Route path="/" element={<V2HomePage />} />
                  {/* Legal (Phase C placeholders — replace with counsel-reviewed content).
                      Paths match the existing footer links (/privacy, /terms). */}
                  <Route path="/terms" element={<TermsPage />} />
                  <Route path="/privacy" element={<PrivacyPage />} />
                  <Route path="/refund" element={<RefundPage />} />
                  <Route path="/terms/content-passes" element={<PassTermsOfSalePage />} />
                  <Route path="/terms/creator-passes" element={<CreatorPassTermsPage />} />
                  <Route path="/v2" element={<V2HomePage />} />
                  <Route path="/signup" element={<AuthRouteAliasRedirect to="/sign-up" />} />
                  <Route path="/signin" element={<AuthRouteAliasRedirect to="/sign-in" />} />
                  <Route path="/discover" element={<DiscoveryPage />} />
                  <Route path="/search" element={<SearchPage />} />
                  <Route path="/video/:id" element={<SingleVideo />} />
                  <Route path="/nft-marketplace" element={<NFTMarketplace />} />
                  <Route path="/leaderboard" element={<Leaderboard />} />

                  {/* AI Thumbnail Landing Page */}
                  <Route path="/ai-thumbnails" element={<LandingMoved />} />

                  {/* AI Thumbnails' own sign-in and sign-up (Clerk's steps are sub-paths), and the
                      one address they all end on. base.tube's /sign-in, /sign-up and onboarding are separate. */}
                  <Route path="/ai-thumbnails/sign-in/*" element={<AIThumbnailsSignInPage />} />
                  <Route path="/ai-thumbnails/sign-up/*" element={<AIThumbnailsSignUpPage />} />
                  <Route path="/ai-thumbnails/auth/continue" element={<AIThumbnailsAuthContinue />} />

                  {/* CTR Thumbnail Engine Routes (under ai-thumbnails namespace) */}
                  <Route path="/ai-thumbnails/creative" element={<Navigate to="/ai-thumbnails/generate" replace />} />
                  <Route path="/ai-thumbnails/studio/*" element={<StudioRouteRedirect />} />
                  <Route element={studioPage(<StudioFrame />)}>
                    <Route path="/ai-thumbnails/audit" element={<CTRAuditPage />} />
                    <Route path="/ai-thumbnails/channel-audit" element={<CTRChannelAuditPage />} />
                    <Route path="/ai-thumbnails/generate" element={<CTRGeneratePage />} />
                    <Route path="/ai-thumbnails/projects" element={<StudioProjectsPage />} />
                    <Route path="/ai-thumbnails/projects/profiles" element={<StudioProfilesPage />} />
                    <Route path="/ai-thumbnails/projects/compose" element={<StudioCompositionPage />} />
                    <Route path="/ai-thumbnails/projects/batch" element={<StudioBatchReview />} />
                    <Route path="/ai-thumbnails/projects/:projectId" element={<StudioProjectPage />} />
                    <Route path="/ai-thumbnails/gallery" element={<CTRGalleryPage />} />
                    <Route path="/ai-thumbnails/history" element={<AuditHistoryPage />} />
                    <Route path="/ai-thumbnails/settings" element={<CTRSettingsPage />} />
                    <Route path="/ai-thumbnails/settings/:section" element={<CTRSettingsPage />} />
                    {/* Shared-credit plans and the return from their Stripe Checkout. */}
                    <Route path="/ai-thumbnails/pricing" element={<AIThumbnailsPricingPage />} />
                    <Route path="/ai-thumbnails/billing/success" element={<AIThumbnailsBillingSuccessPage />} />
                    {/* Back from the checkout of a credit pack (separate from the NFT-pass /pay/success flow). */}
                    <Route path="/credits/success" element={<CreditsSuccessPage />} />
                    <Route path="/ai-thumbnails/*" element={<StudioNotFound />} />
                  </Route>

                  {/* Content Pass Landing Page */}
                  <Route path="/content-passes" element={<LandingPage />} />

                  {/* Channel-related routes */}
                  <Route path="/channel/:identifier" element={<ChannelDetailPage />} />
                  <Route path="/channel" element={<ChannelPage />} />
                  
                  {/* Move monitoring routes here, before creator hub routes */}
                  {isInternalMonitoringEnabled && (
                    <>
                      <Route
                        path="/monitoring"
                        element={
                          <ProtectedRoute>
                            <MonitoringLayout>
                              <SystemHealth />
                            </MonitoringLayout>
                          </ProtectedRoute>
                        }
                      />
                      <Route
                        path="/monitoring/queue"
                        element={
                          <ProtectedRoute>
                            <MonitoringLayout>
                              <SystemHealth refreshInterval={5000} />
                            </MonitoringLayout>
                          </ProtectedRoute>
                        }
                      />
                    </>
                  )}

                  {/* Creator Hub: one frame for every page. Monetization and the gallery are open to visitors. */}
                  <Route element={studioPage(<HubFrame />)}>
                    <Route path="/creator-hub/monetization" element={<HubMonetizationPage />} />
                    <Route path="/thumbnail-gallery" element={<HubGalleryPage />} />
                    <Route element={<ProtectedRoute fallback={<PageLoading />}><Outlet /></ProtectedRoute>}>
                      <Route path="/creator-hub" element={<HubDashboardPage />} />
                      {/* The old addresses and the workspace's own all open the single
                          upload workspace (UP-UX §4). */}
                      <Route path="/creator-hub/upload" element={<HubUploadsPage />} />
                      <Route path="/creator-hub/uploads" element={<HubUploadsPage />} />
                      <Route path="/creator-hub/uploads/:draftId" element={<HubUploadsPage />} />
                      <Route path="/creator-hub/content-studio" element={<HubUploadsPage />} />
                      <Route path="/creator-hub/analytics" element={<HubAnalyticsPage />} />
                      <Route path="/creator-hub/videos" element={<HubVideosPage />} />
                      <Route path="/creator-hub/channels" element={<HubChannelsPage />} />
                      <Route path="/create-channel" element={<HubCreateChannelPage />} />
                      <Route path="/creator-hub/channels/:channelId" element={<HubChannelSettingsPage />} />
                      <Route path="/creator-hub/revenue-simulator" element={<HubSimulatorPage />} />
                      <Route path="/creator-hub/create-content-pass" element={<HubCreatePassPage />} />
                      <Route path="/creator-hub/passes" element={<HubPassesPage />} />
                      <Route path="/creator-hub/passes/:id" element={<HubPassPage />} />
                      {/* Business: the creator's sales, customers, sources and payouts.
                          /creator-hub/passes stays the same page as Business → Passes
                          (old links and Stripe's return address use it). */}
                      <Route path="/creator-hub/business" element={<BusinessOverviewPage />} />
                      <Route path="/creator-hub/business/customers" element={<BusinessCustomersPage />} />
                      <Route path="/creator-hub/business/customers/:customerId" element={<BusinessCustomerPage />} />
                      <Route path="/creator-hub/business/passes" element={<HubPassesPage />} />
                      <Route path="/creator-hub/business/sources" element={<BusinessSourcesPage />} />
                      <Route path="/creator-hub/business/payouts" element={<BusinessPayoutsPage />} />
                      <Route path="/creator-hub/business/help" element={<BusinessHelpPage />} />
                      {/* API keys for the creator upload API (/v1 on the backend). */}
                      <Route path="/creator-hub/api" element={<HubApiKeysPage />} />
                    </Route>
                  </Route>
                  {/* Old addresses. The channel form never lived under /channels/new: that
                      address opened the settings of a channel called "new". */}
                  <Route path="/creator-hub/channels/new" element={<Navigate to="/create-channel" replace />} />
                  <Route path="/creator-hub/resources" element={<Navigate to="/creator-hub/analytics" replace />} />
                  <Route path="/creator-hub/analytics/growth" element={<Navigate to="/creator-hub/analytics?tab=growth" replace />} />
                  <Route path="/creator-hub/nft-simulator" element={<Navigate to="/creator-hub/revenue-simulator" replace />} />

                  {/* Protected routes */}
                  <Route
                    path="/subscribed"
                    element={
                      <ProtectedRoute>
                        <SubscribedChannelPage />
                      </ProtectedRoute>
                    }
                  />

                  {/* Auth routes */}
                  <Route
                    path="/sign-in/*"
                    element={
                      <AuthPageRoute>
                        <SignInPage />
                      </AuthPageRoute>
                    }
                  />
                  <Route
                    path="/sign-up/*"
                    element={
                      <AuthPageRoute>
                        <SignUpPage />
                      </AuthPageRoute>
                    }
                  />
                  <Route
                    path="/sign-in-web3"
                    element={<WalletFeature><SignInWeb3 /></WalletFeature>}
                  />
                  <Route
                    path="/onboarding"
                    element={
                      <ProtectedRoute>
                        <OnboardingModal />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/onboarding/web3"
                    element={
                      <ProtectedRoute>
                        <OnboardingWeb3 />
                      </ProtectedRoute>
                    }
                  />

                  {/* Public embed route - must be outside auth wrapper */}
                  <Route 
                    path="/embed/:videoId" 
                    element={<EmbedVideo />} 
                  />

                  {/* Add the new MomentNFTMint route before the FAQ routes */}
                  <Route
                    path="/mint/moment-nft"
                    element={
                      <ProtectedRoute>
                        <MomentNFTMintPage />
                      </ProtectedRoute>
                    }
                  />

                  {/* FAQ routes */}
                  <Route path="/faq" element={<FAQPage />} />
                  <Route path="/faq/moment-nfts" element={<MomentNFTsPage />} />
                  <Route path="/faq/points-system" element={<div>Coming Soon</div>} />
                  <Route path="/faq/wallet" element={<div>Coming Soon</div>} />
                  <Route path="/faq/content-creation" element={<div>Coming Soon</div>} />

                  {/* New routes */}
                  <Route path="/p/:slug" element={<WalletFeature><PassDetailsPage /></WalletFeature>} />
                  <Route path="/pay/success" element={<WalletFeature><CheckoutSuccessPage /></WalletFeature>} />

                  <Route path="/credits/cancel" element={<Navigate to="/ai-thumbnails/generate" replace />} />
                  <Route path="/watch/:passId" element={<WatchPassPage />} />

                  {/* The person's own pages: one frame, everything behind the sign-in. */}
                  <Route path="/profile" element={studioPage(<ProfileFrame />)}>
                    <Route element={<ProtectedRoute fallback={<PageLoading />}><Outlet /></ProtectedRoute>}>
                      <Route index element={<ProfilePage />} />
                      <Route path="passes" element={<ProfilePassesPage />} />
                      <Route path="history" element={<ProfileHistoryPage />} />
                      <Route path="points" element={<ProfilePointsPage />} />
                      <Route path="invite" element={<ProfileInvitePage />} />
                      <Route path="settings" element={<ProfileSecurityPage />} />
                    </Route>
                  </Route>
                  <Route path="/my-passes" element={<AuthRouteAliasRedirect to="/profile/passes" />} />

                  {/* Dashboard route */}
                  <Route
                    path="/dashboard/creator"
                    element={<YouTubeReturnPage />}
                  />

                  {/* Catch-all redirect to sign-in */}
                  <Route
                    path="*"
                    element={
                      <SignedOut>
                        <RedirectToSignIn />
                      </SignedOut>
                    }
                  />
                </Routes>
                </SubscriptionCheckoutReturn>
                </Suspense>
                <DescriptionDock />
                <MiniPlayer />
                <ToastContainer />
                <AccountBlockedNotice />
                <ReactQueryDevtools initialIsOpen={false} />
              </div>
              </UploadQueueProvider>
          </VideoProvider>
        </ConfigProvider>
    </ErrorBoundary>
  );
}

export default App;
