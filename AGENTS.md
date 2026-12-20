# AGENTS.md

Guidance for AI coding agents working in this repository.

## What this is

`@tuhinatha/keycloak-react`: a small React library (provider + hook) that wraps `keycloak-js` to sign users in with Keycloak. Published to GitHub Packages, not npmjs. `README.md` is the consumer-facing documentation: update it whenever the public API or behavior changes.

## Commands

```sh
npm install
npm test                        # Vitest, once (jsdom); npm run test:watch to watch
npx vitest run -t "Strict Mode" # run tests whose name matches
npm run lint                    # Biome: lint + format check; npm run format applies fixes
npm run typecheck               # tsc -p tsconfig.json (noEmit, includes tests)
npm run build                   # tsc -p tsconfig.build.json (excludes *.test.*) into dist/
```

CI (`checks.yaml`) runs lint, typecheck and build, and runs typecheck + tests against React 18 and 19 (React 18 via `npm install --no-save react@18 ...`). Node 24 in CI; Changesets CLI v3, Vitest 5 and jsdom need Node `^22.12 || ^24`.

**Linting is Biome, not ESLint, on purpose:** TypeScript is 7.x (the native compiler), which `typescript-eslint` doesn't support. Biome also replaces Prettier (style: no semicolons, single quotes, 2 spaces, ES5 trailing commas). `CHANGELOG.md` is excluded from Biome because Changesets generates it.

To smoke-test the build output, import it as ESM:

```sh
node --input-type=module -e "console.log(Object.keys(await import('./dist/index.js')))"
```

## Architecture

All code is in `src/`:

- `KeyCloakProvider.tsx`: `KeycloakProvider` constructs `Keycloak(config)` and calls `init()` with `initOptions` merged over `{ onLoad: 'check-sso', pkceMethod: 'S256' }`. Not authenticated → `kc.login()` (redirect). Init throws → `errorComponent` + `onError`, **no** redirect. Authenticated → sets `token` and `keycloak` state (children render from here), then loads the profile (failure → `onError`, profile stays `null`). Token handling uses keycloak-js callbacks: `onAuthRefreshSuccess` copies `kc.token` into state so consumers re-render; `onTokenExpired` (when `autoRefreshToken`) calls `updateToken()` and falls back to `login()`.
  - The init effect runs once: a `started` ref guards against React Strict Mode's double effect, and all props except `children` are read on mount (the `biome-ignore` on the effect deps is intentional).
  - `createKeycloakInstance(config, initOptions?)` is a separate public helper with older semantics: it resolves with the instance when signed in and **rejects with the instance** otherwise. The provider doesn't use it.
- `useKeycloak.ts`: reads `KeycloakContext` and throws unless `keycloak` is set, so its return type is non-nullable. The provider renders `loadingComponent`/`errorComponent` inside the context while `keycloak` is null, so those can't call the hook.
- Both modules start with `'use client'` (kept in the tsc output) so the package works in Next.js App Router server components.
- `index.ts`: `export *` from both modules. `export *` does not re-export `default`, so every public API must be a **named** export (`useKeycloak` is exported both ways for this reason).

## Tests

`src/KeycloakProvider.test.tsx` mocks `keycloak-js` with a fake class created in `vi.hoisted` (needed because `vi.mock` is hoisted above the imports). A shared `behaviour` object decides what `init`, `loadUserProfile` and `updateToken` return per test, and `instances` records every constructed client; both are reset in `beforeEach`. Vitest runs without globals, so Testing Library's auto-cleanup is off: the file calls `cleanup()` in `afterEach`.

## Constraints that aren't obvious from one file

- **ESM-only package.** `package.json` has `"type": "module"` and an `exports` map; `tsconfig.json` uses `module`/`moduleResolution: nodenext`. Relative imports in `src/` must include the `.js` extension (`from './KeyCloakProvider.js'`), or the build fails.
- **keycloak-js 26** is ESM-only and its constructor throws without a config, which is why `config` is a required prop (object or URL of a JSON file). `keycloak.json` uses the adapter format (`realm`, `auth-server-url`, `resource`).
- **React 17, 18 and 19 are peer dependencies** (CI tests 18 and 19; React Testing Library 16 doesn't support 17); React and `@types/react` 19 are dev dependencies. Don't use the global `JSX` namespace in public types (removed in `@types/react` 19); use `React.ReactElement`.
- **`dist/` is build output and is gitignored.** It is built in CI by `prepublishOnly` / the `release` script; never commit it.
- The build targets ES2017 with a matching `lib`, so newer runtime APIs are a compile error.

## Releasing (Changesets)

- Every PR that changes the published package needs a changeset: `npx changeset` (interactive), committed under `.changeset/`. While on `0.x`, `minor` = breaking, `patch` = everything else. Docs/CI-only changes can skip it.
- `.github/workflows/release.yaml` runs on every push to `main` with `changesets/action@v2.2.0` (the v2 action is required for Changesets CLI v3). With pending changesets it opens/updates a "Version Packages" PR (`npm run version-packages`, which also refreshes `package-lock.json`); merging that PR runs `npm run release`, which publishes to GitHub Packages and creates the `v<version>` tag and GitHub release.
- Don't run `npm version` or `npm publish` by hand: the workflow publishes whatever version in `package.json` isn't on the registry yet.
- `.github/workflows/checks.yaml` runs on PRs and pushes to `main`; on PRs it also warns (doesn't fail) when there's no changeset. PRs opened by the release bot don't trigger it.
- Dependabot (`.github/dependabot.yml`) groups minor/patch dev-dependency updates weekly; `keycloak-js` and major updates come as separate PRs. A `keycloak-js` update changes what users install, so it needs a changeset before merging.
