# @tuhinatha/keycloak-react

## 1.0.0

### Major Changes

- c05bfd7: Add MIT licence

## 0.2.0

### Minor Changes

- a13dec7: Token refresh, loading and error states, and fixes for React Strict Mode and Next.js.
  
  - New `KeycloakProvider` props: `initOptions` (merged over the defaults), `autoRefreshToken` (default `true`), `loadingComponent`, `errorComponent` and `onError`.
  - The access token is refreshed automatically when it expires, and `useKeycloak()` now returns `token`, which updates (and re-renders consumers) on refresh.
  - Fixed: under React Strict Mode, Keycloak was started twice in development.
  - Fixed: the package can now be used with the Next.js App Router (the provider and hook are marked `'use client'`).
  - Changed: when Keycloak can't be started (for example, the server is unreachable), the provider renders `errorComponent` instead of redirecting to login.
  - Changed: `useKeycloak()` throws when used outside `KeycloakProvider`, and its result is no longer nullable, so the `!` is no longer needed.
  - `createKeycloakInstance` accepts optional `initOptions`.

## 0.1.1

### Patch Changes

- 9e29f57: Clarify which version the upgrade notes in the README refer to.

## 0.1.0

### Minor Changes

- Update to keycloak-js 26 and React 19. Breaking changes:

  - `KeycloakProvider` now requires a `config` prop: a Keycloak config object, or the URL of a JSON config file. To keep using an existing `keycloak.json`, pass `config="/keycloak.json"`. `createKeycloakInstance` also requires a `config` argument.
  - The package is now ESM-only. Apps that use a bundler are not affected; Jest needs to transform this package and `keycloak-js`.
  - `useKeycloak` is now a named export: `import { useKeycloak } from '@tuhinatha/keycloak-react'`.
  - React 17, 18 and 19 are supported, as peer dependencies.
