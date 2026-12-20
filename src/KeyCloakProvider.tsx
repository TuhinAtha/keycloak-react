'use client'

import type {
  KeycloakConfig,
  KeycloakInitOptions,
  KeycloakProfile,
} from 'keycloak-js'
import Keycloak from 'keycloak-js'
import React, { useEffect, useMemo, useRef, useState } from 'react'

const defaultInitOptions: KeycloakInitOptions = {
  onLoad: 'check-sso',
  pkceMethod: 'S256',
}

/**
 * Creates and initializes a Keycloak client. Resolves with the instance when the user is signed in.
 * Rejects with the instance when the user isn't signed in or initialization fails.
 */
export const createKeycloakInstance = async (
  config: KeycloakConfig | string,
  initOptions?: KeycloakInitOptions
): Promise<Keycloak> => {
  const kc = new Keycloak(config)
  let authenticated: boolean
  try {
    authenticated = await kc.init({ ...defaultInitOptions, ...initOptions })
  } catch {
    throw kc
  }
  if (!authenticated) throw kc
  return kc
}

export interface KeycloakContextType {
  keycloak: null | undefined | Keycloak
  userProfile: null | undefined | KeycloakProfile
  /** The current access token. Changes when the token is refreshed, which re-renders consumers. */
  token?: string
}

export const KeycloakContext = React.createContext<KeycloakContextType | null>(
  null
)

export type KeycloakProviderPropsType = {
  /** Keycloak settings, or the URL of a JSON file that holds them (such as '/keycloak.json'). */
  config: KeycloakConfig | string
  /** Options for `keycloak.init()`, merged over the defaults `{ onLoad: 'check-sso', pkceMethod: 'S256' }`. */
  initOptions?: KeycloakInitOptions
  /** Refresh the access token when it expires, and redirect to login if that fails. Default: true. */
  autoRefreshToken?: boolean
  /** Rendered while Keycloak starts and while redirecting to login. Default: nothing. */
  loadingComponent?: React.ReactNode
  /** Rendered when Keycloak can't be initialized, for example when the server is unreachable. Default: nothing. */
  errorComponent?: React.ReactNode
  /** Called when initialization or loading the user profile fails. */
  onError?: (error: unknown) => void
  children: React.ReactNode
}

/**
 * Signs the user in with Keycloak and renders `children` only once they are signed in.
 * All props except `children` are read once, on mount.
 */
export const KeycloakProvider = ({
  config,
  initOptions,
  autoRefreshToken = true,
  loadingComponent = null,
  errorComponent = null,
  onError,
  children,
}: KeycloakProviderPropsType): React.ReactElement => {
  const [keycloak, setKeycloak] = useState<Keycloak | null>(null)
  const [userProfile, setUserProfile] = useState<KeycloakProfile | null>(null)
  const [token, setToken] = useState<string | undefined>(undefined)
  const [failed, setFailed] = useState(false)
  // React Strict Mode runs effects twice in development; a Keycloak client must only be started once.
  const started = useRef(false)

  // biome-ignore lint/correctness/useExhaustiveDependencies: Keycloak is started once, on mount; later prop changes are ignored by design.
  useEffect(() => {
    if (started.current) return
    started.current = true

    const start = async () => {
      let kc: Keycloak
      let authenticated: boolean
      try {
        kc = new Keycloak(config)
        authenticated = await kc.init({ ...defaultInitOptions, ...initOptions })
      } catch (error) {
        setFailed(true)
        onError?.(error)
        return
      }

      if (!authenticated) {
        await kc.login()
        return
      }

      kc.onAuthRefreshSuccess = () => setToken(kc.token)
      if (autoRefreshToken) {
        kc.onTokenExpired = () => {
          kc.updateToken().catch(() => kc.login())
        }
      }

      setToken(kc.token)
      setKeycloak(kc)

      try {
        setUserProfile(await kc.loadUserProfile())
      } catch (error) {
        onError?.(error)
      }
    }
    start()
  }, [])

  const value = useMemo(
    () => ({ keycloak, userProfile, token }),
    [keycloak, userProfile, token]
  )

  let content: React.ReactNode = children
  if (failed) content = errorComponent
  else if (!keycloak) content = loadingComponent

  return (
    <KeycloakContext.Provider value={value}>{content}</KeycloakContext.Provider>
  )
}
