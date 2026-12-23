# Base.Tube App Architecture Documentation

## 📋 Table of Contents
1. [Application Overview](#application-overview)
2. [Routing Structure](#routing-structure)
3. [Layout Components](#layout-components)
4. [Context Providers](#context-providers)
5. [Protected Routes](#protected-routes)
6. [Code Organization](#code-organization)
7. [Performance Optimizations](#performance-optimizations)

## 🎯 Application Overview

Base.Tube is built as a single-page application (SPA) using React Router v6 for navigation. The app features a complex routing system that handles both public and protected routes, multiple authentication methods, and specialized layouts for different user roles.

### Key Architecture Features
- **Multi-Auth System**: Supports both traditional (Clerk) and Web3 authentication
- **Role-Based Layouts**: Different layouts for public, authenticated, and creator users
- **Lazy Loading**: Code splitting for performance optimization
- **Context Providers**: Centralized state management for various app features
- **Protected Routes**: Authentication guards and route protection

## 🗺️ Routing Structure

### Public Routes
Routes accessible without authentication:

```typescript
// Core public routes
<Route path="/" element={<HomePage />} />
<Route path="/discover" element={<DiscoveryPage />} />
<Route path="/search" element={<SearchPage />} />
<Route path="/video/:id" element={<SingleVideo />} />
<Route path="/nft-marketplace" element={<NFTMarketplace />} />
<Route path="/leaderboard" element={<Leaderboard />} />

// Content Pass Landing
<Route path="/content-passes" element={<LandingPage />} />

// Channel pages
<Route path="/channel/:identifier" element={<ChannelDetailPage />} />
<Route path="/channel" element={<ChannelPage />} />

// Pass-related public routes
<Route path="/p/:slug" element={<PassDetailsPage />} />
<Route path="/pay/success" element={<CheckoutSuccessPage />} />
<Route path="/watch/:passId" element={<WatchPassPage />} />

// Public embed (outside auth wrapper)
<Route path="/embed/:videoId" element={<EmbedVideo />} />

// FAQ and info pages
<Route path="/faq" element={<FAQPage />} />
<Route path="/faq/moment-nfts" element={<MomentNFTsPage />} />
```

### Authentication Routes
Routes for sign-in and registration:

```typescript
// Traditional authentication
<Route path="/sign-in/*" element={
  <SignedOut>
    <SignInPage />
  </SignedOut>
} />
<Route path="/sign-up/*" element={
  <SignedOut>
    <SignUpPage />
  </SignedOut>
} />

// Web3 authentication
<Route path="/sign-in-web3" element={<SignInWeb3 />} />

// Onboarding flows
<Route path="/onboarding" element={
  <ProtectedRoute>
    <OnboardingModal />
  </ProtectedRoute>
} />
<Route path="/onboarding/web3" element={
  <ProtectedRoute>
    <OnboardingWeb3 />
  </ProtectedRoute>
} />
```

### Protected Routes
Routes requiring authentication:

```typescript
// One frame (src/studio/profile/ProfileFrame.tsx) for a person's own pages: the menu stays
<Route path="/profile" element={<ProtectedRoute><ProfileFrame /></ProtectedRoute>}>
  <Route index element={<ProfilePage />} />
  <Route path="passes" element={<MyPassesPage />} /> {/* /my-passes leads here */}
  <Route path="history" element={<HistoryPage />} />
  <Route path="points" element={<PointsPage />} />
  <Route path="invite" element={<InvitePage />} />
  <Route path="settings" element={<SecurityPage />} />
</Route>

// User content management
<Route path="/subscribed" element={
  <ProtectedRoute>
    <SubscribedChannelPage />
  </ProtectedRoute>
} />

// Special features
<Route path="/mint/moment-nft" element={
  <ProtectedRoute>
    <MomentNFTMintPage />
  </ProtectedRoute>
} />
```

### Creator Hub Routes
Specialized routes for content creators with custom layout:

```typescript
// One frame (src/studio/hub/HubFrame.tsx) for every page: the menu and the chosen channel stay
<Route element={<HubFrame />}>
  <Route path="/creator-hub/monetization" element={<HubMonetizationPage />} /> {/* open to visitors */}
  <Route element={<ProtectedRoute><Outlet /></ProtectedRoute>}>
    <Route path="/creator-hub" element={<HubDashboardPage />} />
    <Route path="/creator-hub/uploads" element={<HubUploadsPage />} />
    <Route path="/create-channel" element={<HubCreateChannelPage />} />
    {/* ... */}
  </Route>
</Route>
```

### System Monitoring Routes
Administrative routes for system health:

```typescript
<Route path="/monitoring" element={
  <ProtectedRoute>
    <MonitoringLayout>
      <SystemHealth />
    </MonitoringLayout>
  </ProtectedRoute>
} />
<Route path="/monitoring/queue" element={
  <ProtectedRoute>
    <MonitoringLayout>
      <SystemHealth refreshInterval={5000} />
    </MonitoringLayout>
  </ProtectedRoute>
} />
```

## 🏗️ Layout Components

### 1. Main Layout (Default)
Used for most public routes:

```typescript
// Basic layout with header only
<div className="min-h-screen bg-black">
  <Header className="sticky top-0 z-50" />
  {children}
</div>
```

### 2. Creator Hub Layout
Specialized layout for creator-focused features:

`src/studio/hub/HubFrame.tsx`: a menu beside the page (bars at the top and bottom on a phone), the
channel switcher and the account. It shares `src/studio/shell/AppFrame.tsx` with the AI thumbnail
Studio, and follows `DESIGN.md`. There is no site header inside it. The profile
(`src/studio/profile/ProfileFrame.tsx`) is built the same way.

### 3. Monitoring Layout
Simplified layout for system monitoring:

```typescript
const MonitoringLayout: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <div className="min-h-screen bg-[#09090B]">
    <Header className="sticky top-0 z-50" />
    {children}
  </div>
);
```

## 🔗 Context Providers

### Provider Hierarchy
The app uses multiple context providers in a specific hierarchy:

```typescript
<ErrorBoundary>
  <QueryClientProvider client={queryClient}>
    <ConfigProvider>
      <VideoProvider>
        <AuthProvider>
          {/* App content */}
        </AuthProvider>
      </VideoProvider>
    </ConfigProvider>
  </QueryClientProvider>
</ErrorBoundary>
```

### Individual Providers

#### 1. QueryClientProvider
Provides React Query functionality:

```typescript
const queryClient = useMemo(() => new QueryClient({
  defaultOptions: {
    queries: {
      refetchOnWindowFocus: false,
      retry: 2,
      staleTime: Infinity,
      gcTime: 10 * 60 * 1000, // 10 minutes
    },
  },
}), []);
```

#### 2. ConfigProvider
Application configuration management:
- Environment variables
- Feature flags
- API endpoints

#### 3. VideoProvider
Video-specific state management:
- Current video state
- Player settings
- Progress tracking

#### 4. AuthProvider
Authentication state management:
- User authentication status
- Auth method (traditional vs Web3)
- Session management

#### 5. ChannelSelectionProvider
Creator-specific state (within Creator Hub):
- Selected channel context
- Channel switching logic

## 🛡️ Protected Routes

### 1. ProtectedRoute Component
Basic authentication protection:

```typescript
const ProtectedRoute: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { isAuthenticated } = useAuth();
  
  if (!isAuthenticated) {
    return <RedirectToSignIn />;
  }
  
  return <>{children}</>;
};
```

## 📁 Code Organization

### File Structure
```
src/
├── App.tsx                 # Main application component
├── components/
│   ├── common/            # Shared components
│   ├── pages/             # Page-specific components
│   └── layouts/           # Layout components
├── contexts/              # React contexts
├── hooks/                 # Custom hooks
├── api/                   # API layer
├── types/                 # TypeScript definitions
├── utils/                 # Utility functions
└── styles/                # Global styles
```

### Component Organization Patterns

#### 1. Page Components
Each major route has its own page component:
- `HomePage.tsx` - Landing page
- `SingleVideo.tsx` - Video player page
- `src/studio/hub/dashboard/DashboardPage.tsx` - Creator dashboard

#### 2. Feature-Based Organization
Related components grouped by feature:
- `src/studio/hub/` - The Creator Hub, one folder per page (`analytics`, `videos`, `uploads`, `channels`, `business`, `passes`…)
- `src/studio/profile/` - A person's own pages (`account`, `passes`, `points`, `invite`…)
- `Authentication/` - Auth-related components

#### 3. Shared Components
Reusable components in `common/`:
- `Header.tsx` - Global navigation
- `ErrorBoundary.tsx` - Error handling
- `ProtectedRoute.tsx` - Route protection

## ⚡ Performance Optimizations

### 1. Code Splitting
Lazy loading for large components:

```typescript
const HubGalleryPage = lazy(() => import('./studio/hub/gallery/GalleryPage'));
const HubCreatePassPage = lazy(() => import('./studio/hub/passes/create/CreatePassPage'));

// Usage with Suspense
<Suspense fallback={<LoadingSpinner />}>
  <HubCreatePassPage />
</Suspense>
```

### 2. React Query Configuration
Optimized caching strategy:

```typescript
{
  defaultOptions: {
    queries: {
      refetchOnWindowFocus: false,  // Avoid unnecessary refetches
      retry: 2,                     // Limited retry attempts
      staleTime: Infinity,          // Data stays fresh indefinitely
      gcTime: 10 * 60 * 1000,      // 10-minute garbage collection
    },
  },
}
```

### 3. Route-Level Optimizations
- **Conditional Rendering**: Routes enabled based on authentication state
- **Layout Reuse**: Shared layout components to minimize re-renders

### 4. Component Memoization
Strategic use of React.memo and useMemo:

```typescript
const queryClient = useMemo(() => new QueryClient(config), []);
```

## 🐛 Issues & Improvements

### Current Issues:
• **Route Organization**: Some related routes are scattered throughout the file
• **Layout Duplication**: Similar layout code repeated in multiple places
• **Context Overuse**: Too many context providers potentially impacting performance
• **Error Handling**: Inconsistent error boundaries across different route groups
• **Loading States**: No global loading state management between route transitions

### Potential Improvements:
• **Route Grouping**: Organize routes by feature rather than by protection level
• **Layout Abstraction**: Create a more flexible layout system with composition
• **Context Optimization**: Combine related contexts and optimize provider hierarchy
• **Error Boundary Strategy**: Implement consistent error boundaries for all route groups
• **Loading State Management**: Add global loading indicators for route transitions
• **Route Protection**: Implement role-based route protection beyond just authentication
• **Performance Monitoring**: Add route-level performance tracking
• **SEO Optimization**: Implement proper meta tags and Open Graph data for public routes 