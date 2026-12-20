'use client'

import type Keycloak from 'keycloak-js'
import type { KeycloakProfile } from 'keycloak-js'
import { useContext } from 'react'
import { KeycloakContext } from './KeyCloakProvider.js'

export interface UseKeycloakResult {
  /** The signed-in Keycloak client. */
  keycloak: Keycloak
  /** The user's profile, or null while it loads (or if loading it failed). */
  userProfile: KeycloakProfile | null
  /** The current access token. Changes when the token is refreshed. */
  token: string | undefined
}

/**
 * Returns the Keycloak client, the user's profile and the access token.
 * Throws when called outside `<KeycloakProvider>`, or from its `loadingComponent` / `errorComponent`.
 */
export const useKeycloak = (): UseKeycloakResult => {
  const context = useContext(KeycloakContext)
  if (!context?.keycloak) {
    throw new Error(
      'useKeycloak must be used inside <KeycloakProvider>, by a component rendered once the user is signed in.'
    )
  }
  return {
    keycloak: context.keycloak,
    userProfile: context.userProfile ?? null,
    token: context.token,
  }
}

export default useKeycloak
