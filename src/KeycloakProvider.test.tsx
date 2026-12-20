import { act, cleanup, render, screen, waitFor } from '@testing-library/react'
import { StrictMode } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createKeycloakInstance, KeycloakProvider } from './KeyCloakProvider.js'
import { useKeycloak } from './useKeycloak.js'

// A fake keycloak-js client. `behaviour` decides what its async methods return in each test.
const { FakeKeycloak, instances, behaviour } = vi.hoisted(() => {
  const behaviour = {
    init: (): Promise<boolean> => Promise.resolve(true),
    loadUserProfile: (): Promise<unknown> =>
      Promise.resolve({ username: 'alice' }),
    updateToken: (): Promise<boolean> => Promise.resolve(true),
  }
  const instances: InstanceType<typeof FakeKeycloak>[] = []
  class FakeKeycloak {
    config: unknown
    token: string | undefined = 'token-1'
    onTokenExpired?: () => void
    onAuthRefreshSuccess?: () => void
    init = vi.fn((_options: unknown) => behaviour.init())
    login = vi.fn(() => Promise.resolve())
    loadUserProfile = vi.fn(() => behaviour.loadUserProfile())
    updateToken = vi.fn(() => behaviour.updateToken())
    constructor(config: unknown) {
      this.config = config
      instances.push(this)
    }
  }
  return { FakeKeycloak, instances, behaviour }
})

vi.mock('keycloak-js', () => ({ default: FakeKeycloak }))

const config = { url: 'https://auth.example.com', realm: 'r', clientId: 'c' }

const Consumer = () => {
  const { userProfile, token } = useKeycloak()
  return <p>{`user:${userProfile?.username ?? '-'} token:${token}`}</p>
}

const defaults = { ...behaviour }

beforeEach(() => {
  instances.length = 0
  Object.assign(behaviour, defaults)
})

afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
})

describe('KeycloakProvider', () => {
  it('shows the loading component, then the children once signed in', async () => {
    render(
      <KeycloakProvider config={config} loadingComponent={<p>loading</p>}>
        <Consumer />
      </KeycloakProvider>
    )

    expect(screen.getByText('loading')).toBeTruthy()
    expect(await screen.findByText('user:alice token:token-1')).toBeTruthy()
    expect(instances).toHaveLength(1)
    expect(instances[0].config).toBe(config)
    expect(instances[0].init).toHaveBeenCalledWith({
      onLoad: 'check-sso',
      pkceMethod: 'S256',
    })
  })

  it('merges initOptions over the defaults', async () => {
    render(
      <KeycloakProvider
        config="/keycloak.json"
        initOptions={{ onLoad: 'login-required', checkLoginIframe: false }}
      >
        <Consumer />
      </KeycloakProvider>
    )

    await screen.findByText(/user:/)
    expect(instances[0].config).toBe('/keycloak.json')
    expect(instances[0].init).toHaveBeenCalledWith({
      onLoad: 'login-required',
      pkceMethod: 'S256',
      checkLoginIframe: false,
    })
  })

  it('redirects to login when the user is not signed in', async () => {
    behaviour.init = () => Promise.resolve(false)
    render(
      <KeycloakProvider config={config} loadingComponent={<p>loading</p>}>
        <Consumer />
      </KeycloakProvider>
    )

    await waitFor(() => expect(instances[0].login).toHaveBeenCalledOnce())
    expect(screen.getByText('loading')).toBeTruthy()
    expect(screen.queryByText(/user:/)).toBeNull()
  })

  it('shows the error component, and does not redirect, when initialization fails', async () => {
    const error = new Error('server unreachable')
    behaviour.init = () => Promise.reject(error)
    const onError = vi.fn()
    render(
      <KeycloakProvider
        config={config}
        errorComponent={<p>failed</p>}
        onError={onError}
      >
        <Consumer />
      </KeycloakProvider>
    )

    expect(await screen.findByText('failed')).toBeTruthy()
    expect(onError).toHaveBeenCalledWith(error)
    expect(instances[0].login).not.toHaveBeenCalled()
  })

  it('still renders the children when loading the profile fails', async () => {
    const error = new Error('no profile')
    behaviour.loadUserProfile = () => Promise.reject(error)
    const onError = vi.fn()
    render(
      <KeycloakProvider config={config} onError={onError}>
        <Consumer />
      </KeycloakProvider>
    )

    expect(await screen.findByText('user:- token:token-1')).toBeTruthy()
    await waitFor(() => expect(onError).toHaveBeenCalledWith(error))
  })

  it('starts Keycloak only once under React Strict Mode', async () => {
    render(
      <StrictMode>
        <KeycloakProvider config={config}>
          <Consumer />
        </KeycloakProvider>
      </StrictMode>
    )

    await screen.findByText(/user:alice/)
    expect(instances).toHaveLength(1)
    expect(instances[0].init).toHaveBeenCalledOnce()
  })

  it('re-renders consumers with the new token after a refresh', async () => {
    render(
      <KeycloakProvider config={config}>
        <Consumer />
      </KeycloakProvider>
    )
    await screen.findByText('user:alice token:token-1')

    const kc = instances[0]
    kc.token = 'token-2'
    act(() => kc.onAuthRefreshSuccess?.())

    expect(await screen.findByText('user:alice token:token-2')).toBeTruthy()
  })

  it('refreshes an expired token, and redirects to login if that fails', async () => {
    render(
      <KeycloakProvider config={config}>
        <Consumer />
      </KeycloakProvider>
    )
    await screen.findByText(/user:alice/)
    const kc = instances[0]

    kc.onTokenExpired?.()
    expect(kc.updateToken).toHaveBeenCalledOnce()
    expect(kc.login).not.toHaveBeenCalled()

    behaviour.updateToken = () => Promise.reject(new Error('session expired'))
    kc.onTokenExpired?.()
    await waitFor(() => expect(kc.login).toHaveBeenCalledOnce())
  })

  it('does not refresh tokens when autoRefreshToken is false', async () => {
    render(
      <KeycloakProvider config={config} autoRefreshToken={false}>
        <Consumer />
      </KeycloakProvider>
    )
    await screen.findByText(/user:alice/)

    expect(instances[0].onTokenExpired).toBeUndefined()
  })
})

describe('useKeycloak', () => {
  it('throws outside KeycloakProvider', () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    expect(() => render(<Consumer />)).toThrow(
      /useKeycloak must be used inside <KeycloakProvider>/
    )
  })
})

describe('createKeycloakInstance', () => {
  it('resolves with the instance when signed in', async () => {
    const kc = await createKeycloakInstance(config)
    expect(kc).toBe(instances[0])
  })

  it('rejects with the instance when not signed in', async () => {
    behaviour.init = () => Promise.resolve(false)
    await expect(createKeycloakInstance(config)).rejects.toBe(instances[0])
  })

  it('rejects with the instance when initialization fails', async () => {
    behaviour.init = () => Promise.reject(new Error('boom'))
    await expect(createKeycloakInstance(config)).rejects.toBe(instances[0])
  })
})
