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

`react` and `react-dom` (version 17, 18 or 19) are peer dependencies, so your app provides them.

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

In the file, `resource` is the client ID. The provider reads `config` once, when it mounts, so changing the prop later has no effect.

In Keycloak, set the client up as a public client, with your app's URL in its valid redirect URIs and web origins.

## Usage

```tsx
import { KeycloakProvider, useKeycloak } from '@tuhinatha/keycloak-react'

const Profile = () => {
  const { keycloak, userProfile } = useKeycloak()!

  return (
    <div>
      <p>Signed in as {userProfile?.username}</p>
      <button onClick={() => keycloak?.logout()}>Log out</button>
    </div>
  )
}

const App = () => (
  <KeycloakProvider config="/keycloak.json">
    <Profile />
  </KeycloakProvider>
)
```

`useKeycloak` returns `null` when it's called outside `KeycloakProvider`, which is why its type includes `null`. Inside the provider it always returns a value, so the example uses `!`.

To send the access token to your API:

```ts
const { keycloak } = useKeycloak()!

await keycloak?.updateToken(30) // refresh the token if it expires within 30 seconds
fetch('/api/data', {
  headers: { Authorization: `Bearer ${keycloak?.token}` },
})
```

## API

### `<KeycloakProvider config={...}>`

`config` (required) is a `KeycloakConfig` object or the URL of a JSON config file. On mount, the provider starts Keycloak with `onLoad: 'check-sso'` and PKCE (`S256`).

- If the user is signed in, it loads their profile and renders its children.
- If not, it calls `keycloak.login()`, which redirects to the Keycloak login page.

Nothing inside the provider renders until a user is signed in.

### `useKeycloak()`

Returns `{ keycloak, userProfile }`:

- `keycloak`: the [`keycloak-js`](https://www.keycloak.org/docs/latest/securing_apps/#_javascript_adapter) instance, with `token`, `logout()`, `updateToken()`, `hasRealmRole()` and the rest.
- `userProfile`: the user's `KeycloakProfile` (`username`, `email`, `firstName`, `lastName` and so on). It is `null` for a moment after the first render, while the profile loads.

### `createKeycloakInstance(config)`

The function the provider uses to set up Keycloak. It takes the same `config` as the provider, creates a client, initializes it the same way, and resolves with the instance if the user is signed in. If the user isn't signed in, or setup fails, it rejects with the instance.

## Upgrading from 0.0.5 or earlier

Version 0.1.0 moved to `keycloak-js` 26, which no longer loads `keycloak.json` by default. Two changes are needed in apps:

1. **Pass `config` to `KeycloakProvider`.** To keep using your existing `keycloak.json`, change `<KeycloakProvider>` to `<KeycloakProvider config="/keycloak.json">`. The file's format is unchanged. Calls to `createKeycloakInstance()` also need a `config` argument.
2. **ESM-only.** The package can no longer be loaded with `require()`. Apps that use a bundler aren't affected. Jest needs the setting shown under [Install](#install).

## Development

```sh
npm install
npm run build   # compiles src/ to dist/
```

`dist/` is build output and isn't committed. Every pull request and push to `main` is built and tested in CI.

## Releasing

Releases are managed with [Changesets](https://github.com/changesets/changesets) and published by the release workflow.

1. **In each pull request that changes the package**, run `npx changeset`. Pick the bump (`patch`, `minor` or `major`) and write a line for the changelog. Commit the file it creates in `.changeset/`. Changes that don't need a release, such as docs or CI, can skip this.
2. **When the pull request is merged into `main`**, the release workflow opens a "Version Packages" pull request, or updates it if one is already open. That pull request bumps the version in `package.json` and adds the changes to `CHANGELOG.md`. It collects every changeset merged since the last release.
3. **When you merge the "Version Packages" pull request**, the workflow builds the package, publishes it to GitHub Packages, and creates a `v<version>` git tag and GitHub release.

While the version is `0.x`, use `minor` for breaking changes and `patch` for everything else.

Don't run `npm version` or publish by hand: the workflow publishes whatever version is in `package.json` if it isn't on the registry yet.
