# @tuhinatha/keycloak-react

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
