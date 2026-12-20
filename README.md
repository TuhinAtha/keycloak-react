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

`react` and `react-dom` (version 17 or 18) are peer dependencies, so your app provides them.

## Configure Keycloak

`KeycloakProvider` creates its Keycloak client with no options. `keycloak-js` then loads its settings from `keycloak.json`, fetched relative to the page. For most apps, put the file in your public folder so it's served from the site root:

```json
{
  "realm": "my-realm",
  "auth-server-url": "https://auth.example.com/",
  "resource": "my-client-id"
}
```

`resource` is the client ID. Configure the client in Keycloak as a public client, with your app's URL in its valid redirect URIs and web origins.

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
  <KeycloakProvider>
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

### `<KeycloakProvider>`

On mount, it starts Keycloak with `onLoad: 'check-sso'` and PKCE (`S256`).

- If the user is signed in, it loads their profile and renders its children.
- If not, it calls `keycloak.login()`, which redirects to the Keycloak login page.

Nothing inside the provider renders until a user is signed in.

### `useKeycloak()`

Returns `{ keycloak, userProfile }`:

- `keycloak`: the [`keycloak-js`](https://www.keycloak.org/docs/latest/securing_apps/#_javascript_adapter) instance, with `token`, `logout()`, `updateToken()`, `hasRealmRole()` and the rest.
- `userProfile`: the user's `KeycloakProfile` (`username`, `email`, `firstName`, `lastName` and so on). It is `null` for a moment after the first render, while the profile loads.

### `createKeycloakInstance(config?)`

The function the provider uses to set up Keycloak. It creates a client, initializes it the same way, and resolves with the instance if the user is signed in. If the user isn't signed in, or setup fails, it rejects with the instance. Pass a `KeycloakConfig` to skip `keycloak.json`.

## Development

```sh
npm install
npm run build   # compiles src/ to dist/
```

When a pull request is merged, a GitHub Action bumps the patch version, builds the package and publishes it to GitHub Packages.
