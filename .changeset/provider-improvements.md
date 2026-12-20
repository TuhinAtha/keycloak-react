---
"@tuhinatha/keycloak-react": minor
---

Token refresh, loading and error states, and fixes for React Strict Mode and Next.js.

- New `KeycloakProvider` props: `initOptions` (merged over the defaults), `autoRefreshToken` (default `true`), `loadingComponent`, `errorComponent` and `onError`.
- The access token is refreshed automatically when it expires, and `useKeycloak()` now returns `token`, which updates (and re-renders consumers) on refresh.
- Fixed: under React Strict Mode, Keycloak was started twice in development.
- Fixed: the package can now be used with the Next.js App Router (the provider and hook are marked `'use client'`).
- Changed: when Keycloak can't be started (for example, the server is unreachable), the provider renders `errorComponent` instead of redirecting to login.
- Changed: `useKeycloak()` throws when used outside `KeycloakProvider`, and its result is no longer nullable, so the `!` is no longer needed.
- `createKeycloakInstance` accepts optional `initOptions`.
