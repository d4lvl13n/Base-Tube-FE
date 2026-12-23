# CLAUDE.md

## Code navigation

- For callers, change impact or code flow, **query SpannerCG first** in the current checkout.
  Discover deferred MCP tools by name. Use `spannercg_callers` for direct callers,
  `spannercg_impact` for dependencies, `spannercg_node` for a definition and
  `spannercg_explore` for a flow. Prefer exact identifiers and paths. Wait for the result
  before widening the search. Avoid repeating a complete answer with a repository-wide scan.
- Use `rg` directly for literals, configuration and docs. If MCP is unavailable, use the
  equivalent `spannercg` CLI command or normal search. A graph may lag edits or belong to
  another worktree. Check gaps, critical logic and HTTP/queue boundaries against the current
  source, diff and tests. An empty result cannot prove absence.

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Build & Development Commands

```bash
# Development
npm start                    # Start dev server (Create React App)

# Build
npm run build               # Production build (sourcemaps disabled)

# Testing
npm test                    # Run Jest tests in watch mode
npm test -- --watchAll=false # Run all tests once
npm test -- --testPathPattern="auth" # Run tests matching pattern
npm test -- path/to/file.test.ts     # Run single test file
```

## Studio Design (read before touching any Studio, Creator Hub, profile or public screen)

The AI thumbnail Studio (`/ai-thumbnails/*`), the Creator Hub (`/creator-hub/*`) and the profile
(`/profile/*`) have one design system: `DESIGN.md`. It is mandatory for any change a user can see
there: layout, text, color, motion, a new component.

1. Read all of `DESIGN.md` first. It wins over your own taste and over any design skill or plugin.
2. Reuse what exists: components from `src/studio/ui`, words in `src/studio/copy`, colors in
   `src/studio/tokens.css`. If a component is missing, add it there; never style around it.
3. Run `npm run lint:studio` before you finish: 0 problems. It checks colors, hard-coded text and
   decoration only. Go through the rest of `DESIGN.md` yourself.
4. Look at the result in the running app, at 1440, 768 and 375 px wide.
5. To change a rule, ask the product owner first, then change `DESIGN.md` and the code together.

Every Creator Hub page is in `src/studio/hub`, every profile page in `src/studio/profile`, every
public page (home, Discover, video, channels, search, subscriptions, leaderboard, sign-in) in
`src/studio/site`. The public site has its own section in `DESIGN.md`: it must feel original, not
like YouTube.

The pass pages, the help and legal pages and the landing pages do not follow `DESIGN.md` yet.

## Architecture Overview

### Tech Stack
- **React 18** with TypeScript (Create React App)
- **Tailwind CSS** + styled-components for styling
- **TanStack Query** (React Query) for server state management
- **Clerk** + **Web3 (wagmi/viem/RainbowKit)** for dual authentication
- **Axios** for API requests with auth interceptors

### Authentication System (Dual-Auth Pattern)
The app supports two authentication methods that can work independently:

1. **Clerk Authentication** - Email/password sign-in
2. **Web3 Authentication** - Wallet-based sign-in (wagmi + RainbowKit on Base chain)

Auth method is stored in `localStorage.getItem('auth_method')` as `'clerk'` or `'web3'`.

**Wallet Linking for Clerk Users:** When a Clerk-authenticated user connects a wallet, the app links it to their existing account instead of creating a new Web3 account. This is controlled by:
- `sessionStorage.getItem('wallet_connect_intent')` - Set to `'link'` before opening wallet modal
- `useWeb3Auth.ts` auto-connect guard checks for Clerk session and intent
- `useLinkWallet.ts` handles the actual linking API call

Key files:
- `src/contexts/AuthContext.tsx` - Web3 auth context (wraps useWeb3Auth hook)
- `src/hooks/useWeb3Auth.ts` - Web3 wallet connection, signature verification, auto-connect guard
- `src/hooks/useLinkWallet.ts` - Wallet linking for Clerk users
- `src/hooks/useRequireAuth.ts` - Auth gating for protected routes
- `src/api/index.ts` - Axios interceptor that injects Clerk token or uses Web3 cookies

### API Layer
- Base URL configured via `REACT_APP_API_URL` env variable
- All API modules in `src/api/` use the shared axios instance from `src/api/index.ts`
- Auth tokens are automatically injected via axios interceptors
- 2-minute timeout for long operations (image generation)

### Context Providers (wrap order in App.tsx)
```
QueryClientProvider
  └── ConfigProvider (view config from API, 1hr cache)
      └── VideoProvider (comments panel state)
          └── AuthProvider (Web3 auth state)
              └── ChannelSelectionProvider (creator hub channel selection)
```

### Key Features

**CTR Thumbnail Engine** (`/ai-thumbnails/*`)
- AI-powered thumbnail audit and generation
- Quota-based system (audit/generate limits)
- Face reference uploads for consistency
- Hook: `src/hooks/useCTREngine.ts`
- API: `src/api/ctr.ts`

**Creator Hub** (`/creator-hub/*`)
- Protected routes inside one frame: `src/studio/hub/HubFrame.tsx` (menu, channel switcher, account)
- Video upload, channel management, analytics
- Uses `ChannelSelectionProvider` for multi-channel creators

**Content Pass/NFT System** (`/content-passes`, `/p/:slug`, `/watch/:passId`)
- Token-gated content access with secure video URL system
- On-chain pass verification
- Hooks: `usePass.ts`, `useOnchainPass.ts`, `usePlayToken.ts`
- Video playback routes based on `storage_tier`:
  - `external` (YouTube, etc.) → play-token endpoint
  - `standard`/`premium`/`cdn`/`decentralised` → signed-url endpoint

### Routing Structure
- Public routes: Home, Discover, Video player, Channels, Search, Leaderboard
- Protected routes: Profile, Subscriptions, Creator Hub (all sub-routes)
- Sign-in: one page for email and wallet, `/sign-in` (`/sign-in-web3` leads there). `src/studio/site/join/returnTo.ts` brings the person back to the page they were on
- Special layouts: `SiteFrame` (public pages), `HubFrame` (Creator Hub), `ProfileFrame` (profile), `StudioFrame` (AI thumbnails), `MonitoringLayout`

### Testing Setup
- Jest with React Testing Library
- MSW handlers prepared in `src/mocks/` (Node 18+ compatibility issues noted)
- Browser API mocks in `src/setupTests.ts` (localStorage, matchMedia, ResizeObserver, IntersectionObserver)
- Jest config handles wagmi/viem ES module transforms

### Type Definitions
All types in `src/types/`:
- `video.ts` - Video, VideoStatus, pagination types
- `channel.ts` - Channel types
- `auth.ts` - User, AuthenticationStep, LoginResponse
- `ctr.ts` - CTR engine types (audit, generation, quota)
- `pass.ts`, `onchainPass.ts` - NFT/pass types

### Styling
- Studio screens (`/ai-thumbnails/*`), Creator Hub pages (`src/studio/hub`), profile pages (`src/studio/profile`) and public pages (`src/studio/site`): `DESIGN.md` only, see "Studio Design" above. The lines below are for the rest of the site.
- Tailwind with custom `base-orange` color (#fa7517)
- Custom shimmer animation for loading states
- Dark theme

## Environment Variables
Required in `.env`:
- `REACT_APP_API_URL` - Backend API base URL
- Clerk keys (see Clerk docs)
- Web3/wallet configuration

## Monorepo Layout & Mobile Contract (read before touching src/api or the SDK)

This repo holds BOTH apps on `main` (single-branch model — do not create long-lived feature branches):
- **Web** (CRA): `src/` — deploys with the backend, redeployable in minutes.
- **Mobile** (Expo): `apps/mobile/` consuming `packages/api-sdk` (`@basetube/api`). Mobile binaries can't be hot-fixed once shipped.

**Rules:**
1. The mobile app must ONLY call the backend through `packages/api-sdk` — never duplicate endpoint calls inside `apps/mobile`.
2. When the SDK adds/changes an endpoint, regenerate the surface list in `base-be/docs/MOBILE_CONTRACT_SURFACE.md` (command is in that file) and commit it there.
3. Backend route changes touching the SDK surface must be additive or land with an SDK update + green SDK tests (`npm test -w @basetube/api`) in the same session. Same rule for the web layer (`src/api/*`), but web coordination is same-day, not release-gated.
4. After ANY contract-affecting change, run the SDK tests; after web `src/api` changes, run the web tests.

Handoff/backlog: `docs/HANDOFF_CONTRACT_FIXES.md`.
