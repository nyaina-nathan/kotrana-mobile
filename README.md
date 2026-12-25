# Kotrana

Kotrana is the mobile and web client for tracking workouts, weekly splits, exercises, and body weight. It is built with [Expo](https://expo.dev) and [Expo Router](https://docs.expo.dev/router/introduction/).

The native apps (iOS and Android) are local-first: a per-user SQLite database is the source of truth, and changes sync with the [Kotrana API](https://github.com/nyaina-nathan/kotrana-back) (`kotrana-back`). The web build is online-only and calls the same HTTP API directly.

## Features

- Email/password registration and sign-in with automatic token refresh and session restore
- Home overview with the active split for the day, body-weight summary and trend chart, three-month activity, and shortcuts to log a workout or weight
- Weekly splits with per-day labels, one active split, and create/edit/delete flows
- Exercise library with search and muscle/equipment filters, exercise detail pages, and a personal exercise list with configurable reps or duration tracking
- Workout history with date filtering, manual workout logging, and detail/edit/delete screens
- Active workout mode with an elapsed timer, pause/resume, exercise picker, and set editing with reps, duration, and weights
- Settings for weight unit (`kg`/`lbs`) and light/dark appearance
- Background sync on native and offline-friendly session restore

## Tech stack

- Expo SDK 58, React Native 0.88, React 19, TypeScript
- Expo Router with typed routes and React Compiler enabled
- Expo SQLite, SecureStore, Network, and Crypto for native local-first support
- React Native Reanimated, Gesture Handler, SVG, and `@expo/ui` for the UI
- ESLint via `expo lint`

## Prerequisites

- Node.js (LTS) and npm
- Expo Go or a development build for running on iOS/Android
- A running Kotrana API (`kotrana-back`) with its schema applied and exercise library seeded

## Getting started

1. Install dependencies:

   ```bash
   npm install
   ```

2. Configure the API URL:

   ```bash
   cp .env.example .env
   ```

   Set `EXPO_PUBLIC_API_URL` to the API's base URL including the `/api` prefix, for example `http://localhost:3000/api`.

3. Start the app:

   ```bash
   npx expo start
   ```

   From the Expo CLI you can open the app in Expo Go, an Android emulator, an iOS simulator, or a web browser. You can also use the platform scripts below.

> [!IMPORTANT]
> On a physical device, `localhost` points to the phone itself. Set `EXPO_PUBLIC_API_URL` to an address the device can reach (for example `http://192.168.1.20:3000/api`), and make sure the API is reachable on your local network.

## Environment variables

| Variable | Required | Description |
| --- | --- | --- |
| `EXPO_PUBLIC_API_URL` | Recommended | Public base URL of the API, including `/api`. Read at build time and inlined into the bundle. |

When `EXPO_PUBLIC_API_URL` is unset, the app falls back to port `3000` on the current web hostname (web) or the Expo dev server host (native), using `10.0.2.2` on the Android emulator when the host is `localhost`. Set the variable explicitly for production builds.

For the web deployment, set `EXPO_PUBLIC_API_URL` in the Vercel project for every environment you build. The API's `FRONTEND_URLS` must also include the web app's origin.

## Scripts

| Command | Description |
| --- | --- |
| `npm start` / `npx expo start` | Start the Expo dev server |
| `npm run android` | Start and open on Android |
| `npm run ios` | Start and open on iOS |
| `npm run web` | Start and open in a browser |
| `npm run lint` | Run ESLint via `expo lint` |
| `npx tsc --noEmit` | Typecheck the project |
| `npx expo-doctor` | Check dependency and configuration health |

## How data works

### Native (iOS and Android)

- Each user gets a local SQLite database (`kotrana-<userId>.db`) managed by `expo-sqlite`.
- Reads and writes go through the local store first. Writes mark rows dirty, so the app keeps working without a connection.
- The sync provider triggers a push/pull cycle shortly after writes, on startup and sign-in, when the app returns to the foreground, when the network reconnects, and periodically while the app is active.
- Sync exchanges changes with `POST /api/sync` using a cursor, with soft-deleted rows sent as delete tombstones. Rejected changes are surfaced by the sync engine without blocking accepted ones.
- The access token is kept in memory. The refresh token is stored in the platform secure store (Keychain on iOS, Keystore on Android), and a cached user record lets the app open offline until the session can be verified.

### Web

- The web build uses the HTTP API directly and requires a connection for data operations.
- The access token stays in memory; the refresh token is persisted in `localStorage`.
- The in-progress workout snapshot is stored in AsyncStorage so it survives a reload.

The full API contract is documented in [`docs/openapi.yml`](docs/openapi.yml). See the [kotrana-back README](https://github.com/nyaina-nathan/kotrana-back#readme) for backend setup, environment variables, and endpoint details.

## Project structure

```text
src/
  app/                 Expo Router routes
    (auth)/            login and registration
    (app)/             authenticated area
      (tabs)/          Home, Workouts, Library, Splits
      exercise/        exercise details
      my-exercises.tsx selected exercises
      splits/          split details
      workouts/        active workout and workout details
  components/          shared UI components
  features/            auth, body-weight, home, library, preferences, settings, splits, workouts
  hooks/               shared hooks
  lib/
    api.ts             typed HTTP client and token refresh
    data/              per-platform data store (SQLite on native, HTTP on web)
    db/                SQLite schema and repositories
    sync/              sync engine, provider, cursor state
  theme/               design tokens and theme provider
docs/openapi.yml       API contract
assets/                app icons and splash images
app.json               Expo configuration
vercel.json            Vercel web deployment configuration
```

## Deployment

The repository includes a Vercel configuration for the web build:

- Build command: `npx expo export -p web`
- Output directory: `dist`
- All routes rewrite to `/` for client-side routing

Set `EXPO_PUBLIC_API_URL` in Vercel before building, and add the deployed origin to the backend's `FRONTEND_URLS`. Native builds are not configured in this repository; use [EAS Build](https://docs.expo.dev/build/introduction/) or local Expo tooling.
