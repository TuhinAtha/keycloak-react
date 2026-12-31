# keycloak-react

A React provider and hook for signing users in with [Keycloak](https://www.keycloak.org/), built on [`keycloak-js`](https://www.npmjs.com/package/keycloak-js).

Wrap your app in `KeycloakProvider`. Users who aren't signed in are sent to the Keycloak login page, and your app renders only once a user is signed in. Inside it, `useKeycloak` gives you the Keycloak instance and the user's profile.

## Install

The package is published to GitHub Packages, so tell npm where to find the `@tuhinatha` scope. Add this to an `.npmrc` file in your project (don't commit the token):

```
@tuhinatha:registry=https://npm.pkg.github.com
//npm.pkg.github.com/:_authToken=YOUR_GITHUB_TOKEN
```

The token needs the `read:packages` scope. Then install:

```sh
npm install @tuhinatha/keycloak-react
```

`react` and `react-dom` (version 17, 18 or 19) are peer dependencies, so your app provides them. CI tests against React 18 and 19.

The provider and hook are client components (marked `'use client'`), so with the Next.js App Router you can render `KeycloakProvider` from a server component such as your root layout.

The package is ESM-only, like `keycloak-js` 26, which it's built on. Bundlers such as Vite and webpack handle that without any setup. If your tests run in Jest, tell it to transform both packages, for example with `transformIgnorePatterns: ['/node_modules/(?!(@tuhinatha/keycloak-react|keycloak-js)/)']`.

## Configure Keycloak

Pass your Keycloak settings to `KeycloakProvider` with the `config` prop, either as an object:

```tsx
<KeycloakProvider
  config={{
    url: 'https://auth.example.com',
    realm: 'my-realm',
    clientId: 'my-client-id',
  }}
>
```

or as the URL of a JSON file, such as `config="/keycloak.json"`, where the file looks like this:

```json
{
  "realm": "my-realm",
  "auth-server-url": "https://auth.example.com/",
  "resource": "my-client-id"
}
```

In the file, `resource` is the client ID. The provider reads its props once, when it mounts, so changing `config` later has no effect.

In Keycloak, set the client up as a public client, with your app's URL in its valid redirect URIs and web origins.

## Usage

```tsx
import { KeycloakProvider, useKeycloak } from '@tuhinatha/keycloak-react'

const Profile = () => {
  const { keycloak, userProfile } = useKeycloak()

  return (
    <div>
      <p>Signed in as {userProfile?.username}</p>
      <button onClick={() => keycloak.logout()}>Log out</button>
    </div>
  )
}

const App = () => (
  <KeycloakProvider
    config="/keycloak.json"
    loadingComponent={<p>Signing in…</p>}
    errorComponent={<p>Sign-in is unavailable right now.</p>}
  >
    <Profile />
  </KeycloakProvider>
)
```

To send the access token to your API:

```ts
const { token } = useKeycloak()

fetch('/api/data', {
  headers: { Authorization: `Bearer ${token}` },
})
```

The provider refreshes the token when it expires, and `token` updates when it does, so components using it re-render with the new value. If you need a token that's valid for a minimum time, for example before a long upload, call `await keycloak.updateToken(30)` first.

## API

### `<KeycloakProvider config={...}>`

On mount, the provider starts Keycloak once (also under React Strict Mode):

- If the user is signed in, it renders its children and loads their profile.
- If not, it calls `keycloak.login()`, which redirects to the Keycloak login page.
- If Keycloak can't be started, for example because the server is unreachable, it renders `errorComponent` and calls `onError`. It does not redirect.

Nothing in `children` renders until a user is signed in. All props except `children` are read once, on mount.

| Prop | Default | |
|---|---|---|
| `config` | (required) | A `KeycloakConfig` object, or the URL of a JSON config file. |
| `initOptions` | | Options for `keycloak.init()`, merged over the defaults `{ onLoad: 'check-sso', pkceMethod: 'S256' }`. |
| `autoRefreshToken` | `true` | Refresh the access token when it expires. If the refresh fails (the session has ended), redirect to login. |
| `loadingComponent` | nothing | Rendered while Keycloak starts and while redirecting to login. |
| `errorComponent` | nothing | Rendered when Keycloak can't be started. |
| `onError` | | Called with the error when starting Keycloak or loading the profile fails. |

`loadingComponent` and `errorComponent` render before anyone is signed in, so they can't call `useKeycloak`.

### `useKeycloak()`

Returns `{ keycloak, userProfile, token }`:

- `keycloak`: the signed-in [`keycloak-js`](https://www.keycloak.org/docs/latest/securing_apps/#_javascript_adapter) instance, with `logout()`, `updateToken()`, `hasRealmRole()`, `tokenParsed` and the rest.
- `userProfile`: the user's `KeycloakProfile` (`username`, `email`, `firstName`, `lastName` and so on). It is `null` for a moment after the first render while the profile loads, and stays `null` if loading it fails.
- `token`: the current access token. It changes when the token is refreshed.

It throws an error when called outside `KeycloakProvider`.

### `createKeycloakInstance(config, initOptions?)`

Creates a Keycloak client and initializes it with the same defaults as the provider. Resolves with the instance if the user is signed in. If the user isn't signed in, or setup fails, it rejects with the instance.

## Upgrading from 0.0.5 or earlier

Version 0.1.0 moved to `keycloak-js` 26, which no longer loads `keycloak.json` by default. Two changes are needed in apps:

1. **Pass `config` to `KeycloakProvider`.** To keep using your existing `keycloak.json`, change `<KeycloakProvider>` to `<KeycloakProvider config="/keycloak.json">`. The file's format is unchanged. Calls to `createKeycloakInstance()` also need a `config` argument.
2. **ESM-only.** The package can no longer be loaded with `require()`. Apps that use a bundler aren't affected. Jest needs the setting shown under [Install](#install).

## Development

```sh
npm install
npm test            # run the tests once (Vitest); npm run test:watch to re-run on changes
npm run lint        # lint and check formatting (Biome); npm run format fixes what it can
npm run typecheck   # type-check src/, tests included
npm run build       # compile src/ to dist/
```

`dist/` is build output and isn't committed. CI runs all of these on every pull request and push to `main`, and runs the tests against both React 18 and 19. Dependabot opens weekly pull requests for dependency and GitHub Actions updates.

## Releasing

Releases are managed with [Changesets](https://github.com/changesets/changesets) and published by the release workflow.

1. **In each pull request that changes the package**, run `npx changeset`. Pick the bump (`patch`, `minor` or `major`) and write a line for the changelog. Commit the file it creates in `.changeset/`. Changes that don't need a release, such as docs or CI, can skip this.
2. **When the pull request is merged into `main`**, the release workflow opens a "Version Packages" pull request, or updates it if one is already open. That pull request bumps the version in `package.json` and adds the changes to `CHANGELOG.md`. It collects every changeset merged since the last release.
3. **When you merge the "Version Packages" pull request**, the workflow builds the package, publishes it to GitHub Packages, and creates a `v<version>` git tag and GitHub release.

While the version is `0.x`, use `minor` for breaking changes and `patch` for everything else.

Don't run `npm version` or publish by hand: the workflow publishes whatever version is in `package.json` if it isn't on the registry yet.

## License

[MIT](LICENSE)
