# @basetube/mobile

The Base.Tube app (Expo SDK 54, React Native, TypeScript). It reads the same backend as the website
through [`@basetube/api`](../../packages/api-sdk). Design rules: "The mobile app" in [`DESIGN.md`](../../DESIGN.md).

## Run

From the monorepo root, after `npm install` (Metro reads the SDK from its source, no build needed):

```bash
npm run ios -w @basetube/mobile        # or android, or web
npm run typecheck -w @basetube/mobile  # needs one `npm run build -w @basetube/api` first
```

| Variable | What it does | Without it |
|---|---|---|
| `EXPO_PUBLIC_API_URL` | Address of the backend | `https://beta.base.tube` |
| `EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY` | Sign-in service (Clerk); must belong to the same environment as the backend | the app stops at launch |
| `EXPO_PUBLIC_SHOW_PASSES` | `true` shows the passes, the library and the checkout | hidden |

## What is where

| Folder | Holds |
|---|---|
| `app/(app)/(tabs)` | Home, Discover, Search, Subscriptions, Profile |
| `app/(app)` | Video, channel, channels, settings, edit profile, delete account, and the pass pages |
| `app/(auth)` | Sign-in, sign-up, new password, username |
| `src/ui` | Building blocks |
| `src/site`, `src/watch`, `src/passes`, `src/auth` | Parts of the public pages, the video page, the passes, the sign-in |
| `src/copy.ts` | Every word the app says |
| `src/config.ts` | Addresses of the website, legal pages, support, and the pass switch |

## Good to know

- **Sign in with Apple** is written but off. Apple asks for it in an app that offers Google, so it must be on
  before the App Store. To turn it on: enable Apple in the Clerk dashboard with the bundle id `tube.base.mobile`,
  set `ios.usesAppleSignIn` to `true` in `app.json`, then run one build without `--non-interactive` and sign in to
  the Apple account: that adds the permission to the app. The builds after it need nothing.
- **Deleting an account** deletes the Clerk user. The backend then removes the rest when Clerk tells it
  (`user.deleted` webhook). Clerk asks for the password or an emailed code first if the sign-in is not recent.
- `metro.config.js` explains why some packages are pointed to by hand.

## TestFlight

```bash
cd apps/mobile
npx eas-cli@latest build --platform ios --profile production --auto-submit
```

The build number goes up by itself. The version is in `app.json`.
