import React, { lazy, Suspense } from 'react';
import { Routes, Route, Navigate, Outlet, useLocation } from 'react-router-dom';
import { ToastContainer } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';
import PlainHeader from './components/common/PlainHeader';
import ProtectedRoute from './components/pages/ProtectedRoute';
import PageLoading from './studio/shell/PageLoading';
import JoinGate from './studio/site/join/JoinGate';
import ErrorBoundary from './components/common/ErrorBoundary';
import AccountBlockedNotice from './components/common/AccountBlockedNotice';
import Loader from './components/common/Loader';
import ReferralAttributionBridge from './components/common/ReferralAttributionBridge';
import CryptoResumeBridge from './components/common/CryptoResumeBridge';
import StudioFunnelBridge from './components/common/StudioFunnelBridge';
import SubscriptionCheckoutReturn from './components/common/SubscriptionCheckoutReturn';
import { ReactQueryDevtools } from '@tanstack/react-query-devtools';
import { loadChannelPage, loadHomePage, loadPassPage, loadSiteFrame, loadVideoPage } from './routes/publicRouteLoaders';
import { ConfigProvider } from './contexts/ConfigContext';
import './styles/prosemirror.css';
import MiniPlayerPlace from './studio/player/MiniPlayerPlace';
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
const SiteFrame = lazy(loadSiteFrame);
const HomePage = lazy(loadHomePage);
const WatchPage = lazy(loadVideoPage);
const DiscoverPage = lazy(() => import('./studio/site/discover/DiscoverPage'));
const SearchPage = lazy(() => import('./studio/site/search/SearchPage'));
const SubscriptionsPage = lazy(() => import('./studio/site/subscriptions/SubscriptionsPage'));
const SiteNotFound = lazy(() => import('./studio/site/NotFound'));
const LeaderboardPage = lazy(() => import('./studio/site/leaderboard/LeaderboardPage'));
const ChannelsPage = lazy(() => import('./studio/site/channels/ChannelsPage'));
const SignInPage = lazy(() => import('./studio/site/join/SignInPage'));
const SignUpPage = lazy(() => import('./studio/site/join/SignUpPage'));
const ChannelPage = lazy(loadChannelPage);
const HubCreateChannelPage = lazy(() => import('./studio/hub/channels/CreateChannelPage'));
const TermsPage = lazy(() => import('./pages/legal/LegalStubs').then((pages) => ({ default: pages.TermsPage })));
const PrivacyPage = lazy(() => import('./pages/legal/LegalStubs').then((pages) => ({ default: pages.PrivacyPage })));
const RefundPage = lazy(() => import('./pages/legal/LegalStubs').then((pages) => ({ default: pages.RefundPage })));
const PassTermsOfSalePage = lazy(() => import('./pages/legal/PassLegalPages').then((pages) => ({ default: pages.PassTermsOfSalePage })));
const CreatorPassTermsPage = lazy(() => import('./pages/legal/PassLegalPages').then((pages) => ({ default: pages.CreatorPassTermsPage })));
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
const WelcomePage = lazy(() => import('./studio/site/join/WelcomePage'));
const UsernamePage = lazy(() => import('./studio/site/join/UsernamePage'));
const HubSimulatorPage = lazy(() => import('./studio/hub/monetization/SimulatorPage'));
const HubMonetizationPage = lazy(() => import('./studio/hub/monetization/MonetizationPage'));
const EmbedPage = lazy(() => import('./studio/player/EmbedPage'));
const FAQPage = lazy(() => import('./pages/FAQ/index'));
const MomentNFTsPage = lazy(() => import('./pages/FAQ/MomentNFTs'));
const MomentNFTMintPage = lazy(() => import('./pages/MomentNFTMint'));
const PassSalePage = lazy(loadPassPage);
const PassPaidPage = lazy(() => import('./studio/site/pass/PaidPage'));
const CreditsSuccessPage = lazy(() => import('./components/pages/CTREngine/CreditsSuccessPage'));
const PassWatchPage = lazy(() => import('./studio/site/pass/PassWatchPage'));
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
  <div className="min-h-screen bg-[#09090B] pt-16">
    <PlainHeader />
    {children}
  </div>
);

const AuthRouteAliasRedirect: React.FC<{ to: string; state?: unknown }> = ({ to, state }) => {
  const location = useLocation();
  return <Navigate to={`${to}${location.search}`} state={state} replace />;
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
                  {/* Legal (Phase C placeholders — replace with counsel-reviewed content).
                      Paths match the existing footer links (/privacy, /terms). */}
                  <Route path="/terms" element={studioPage(<TermsPage />)} />
                  <Route path="/privacy" element={studioPage(<PrivacyPage />)} />
                  <Route path="/refund" element={studioPage(<RefundPage />)} />
                  <Route path="/terms/content-passes" element={studioPage(<PassTermsOfSalePage />)} />
                  <Route path="/terms/creator-passes" element={studioPage(<CreatorPassTermsPage />)} />
                  <Route path="/v2" element={<Navigate to="/" replace />} />
                  <Route path="/signup" element={<AuthRouteAliasRedirect to="/sign-up" />} />
                  <Route path="/signin" element={<AuthRouteAliasRedirect to="/sign-in" />} />
                  {/* The public pages: one frame, open to everyone but the subscriptions. */}
                  <Route element={studioPage(<SiteFrame />)}>
                    <Route path="/" element={<HomePage />} />
                    <Route path="/discover" element={<DiscoverPage />} />
                    <Route path="/search" element={<SearchPage />} />
                    <Route path="/video/:id" element={<WatchPage />} />
                    <Route path="/channel" element={<ChannelsPage />} />
                    <Route path="/channel/:identifier" element={<ChannelPage />} />
                    <Route path="/leaderboard" element={<LeaderboardPage />} />
                    {/* A pass: its sale page, back from paying, and its videos. */}
                    <Route path="/p/:slug" element={<PassSalePage />} />
                    <Route path="/pay/success" element={<PassPaidPage />} />
                    <Route path="/watch/:passId" element={<PassWatchPage />} />
                    <Route path="/subscribed" element={<ProtectedRoute fallback={<PageLoading />}><SubscriptionsPage /></ProtectedRoute>} />
                  </Route>
                  <Route path="/nft-marketplace" element={<Navigate to="/discover?tab=passes" replace />} />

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

                  {/* Auth routes */}
                  <Route
                    path="/sign-in/*"
                    element={studioPage(<JoinGate><SignInPage /></JoinGate>)}
                  />
                  <Route
                    path="/sign-up/*"
                    element={studioPage(<JoinGate><SignUpPage /></JoinGate>)}
                  />
                  {/* The wallet is on the sign-in page: old links open it there. */}
                  <Route path="/sign-in-web3" element={<AuthRouteAliasRedirect to="/sign-in" state={{ wallet: true }} />} />
                  <Route
                    path="/onboarding"
                    element={studioPage(<ProtectedRoute fallback={null}><WelcomePage /></ProtectedRoute>)}
                  />
                  <Route
                    path="/onboarding/web3"
                    element={studioPage(<ProtectedRoute fallback={null}><UsernamePage /></ProtectedRoute>)}
                  />

                  {/* Public embed route - must be outside auth wrapper */}
                  <Route 
                    path="/embed/:videoId" 
                    element={<EmbedPage />}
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

                  <Route path="/credits/cancel" element={<Navigate to="/ai-thumbnails/generate" replace />} />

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

                  {/* Any other address: said in the public frame, with its menu to go on from. */}
                  <Route element={studioPage(<SiteFrame />)}>
                    <Route path="*" element={<SiteNotFound />} />
                  </Route>
                </Routes>
                </SubscriptionCheckoutReturn>
                </Suspense>
                <MiniPlayerPlace />
                <ToastContainer />
                <AccountBlockedNotice />
                {/* Its round button hides what is under it: only when asked for. */}
                {process.env.REACT_APP_QUERY_DEVTOOLS === 'true' && <ReactQueryDevtools initialIsOpen={false} />}
              </div>
              </UploadQueueProvider>
        </ConfigProvider>
    </ErrorBoundary>
  );
}

export default App;
