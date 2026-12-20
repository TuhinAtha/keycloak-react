# AGENTS.md

Guidance for AI coding agents working in this repository.

## What this is

`@tuhinatha/keycloak-react`: a small React library (provider + hook) that wraps `keycloak-js` to sign users in with Keycloak. Published to GitHub Packages, not npmjs. `README.md` is the consumer-facing documentation: update it whenever the public API or behavior changes.

## Commands

```sh
npm install
npm run build    # deletes dist/ and compiles src/ with tsc; this is also the type check
npm test         # placeholder only (echoes "TESTS PASSED"); there is no test suite or test runner
```

There is no linter. `.prettierrc` sets the style (no semicolons, single quotes, 2 spaces, ES5 trailing commas), but Prettier is not a dependency: use `npx prettier --write src` if formatting.

Changesets CLI v3 needs Node `^22.11 || ^24`; CI uses Node 24.

To smoke-test the build output, import it as ESM:

```sh
node --input-type=module -e "console.log(Object.keys(await import('./dist/index.js')))"
```

## Architecture

All code is in `src/`:

- `KeyCloakProvider.tsx`: `createKeycloakInstance(config)` creates a `Keycloak` client and runs `init({ onLoad: 'check-sso', pkceMethod: 'S256' })`. It resolves with the instance when the user is signed in and **rejects with the instance** otherwise. `KeycloakProvider` relies on that: in its `catch` it calls `kc.login()` on the rejected instance to redirect to Keycloak. On success it stores the instance, then loads the profile into `KeycloakContext`. Children render only once `keycloak` is set, so consumers can assume a signed-in user. The effect has empty deps: `config` is read once on mount, by design (documented in the README).
- `useKeycloak.ts`: `useContext(KeycloakContext)`. Returns `null` outside the provider.
- `index.ts`: `export *` from both modules. `export *` does not re-export `default`, so every public API must be a **named** export (`useKeycloak` is exported both ways for this reason).

## Constraints that aren't obvious from one file

- **ESM-only package.** `package.json` has `"type": "module"` and an `exports` map; `tsconfig.json` uses `module`/`moduleResolution: nodenext`. Relative imports in `src/` must include the `.js` extension (`from './KeyCloakProvider.js'`), or the build fails.
- **keycloak-js 26** is ESM-only and its constructor throws without a config, which is why `config` is a required prop (object or URL of a JSON file). `keycloak.json` uses the adapter format (`realm`, `auth-server-url`, `resource`).
- **React 17, 18 and 19 are peer dependencies**; React and `@types/react` 19 are dev dependencies. Don't use the global `JSX` namespace in public types (removed in `@types/react` 19); use `React.ReactElement`.
- **`dist/` is build output and is gitignored.** It is built in CI by `prepublishOnly` / the `release` script; never commit it.
- The build targets ES2017 with a matching `lib`, so newer runtime APIs are a compile error.

## Releasing (Changesets)

- Every PR that changes the published package needs a changeset: `npx changeset` (interactive), committed under `.changeset/`. While on `0.x`, `minor` = breaking, `patch` = everything else. Docs/CI-only changes can skip it.
- `.github/workflows/release.yaml` runs on every push to `main` with `changesets/action@v2.2.0` (the v2 action is required for Changesets CLI v3). With pending changesets it opens/updates a "Version Packages" PR (`npm run version-packages`, which also refreshes `package-lock.json`); merging that PR runs `npm run release`, which publishes to GitHub Packages and creates the `v<version>` tag and GitHub release.
- Don't run `npm version` or `npm publish` by hand: the workflow publishes whatever version in `package.json` isn't on the registry yet.
- `.github/workflows/checks.yaml` builds and tests on PRs and pushes to `main`. PRs opened by the release bot don't trigger it.
