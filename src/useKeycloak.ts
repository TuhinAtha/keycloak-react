import { useContext } from "react"
import { KeycloakContext } from "./KeyCloakProvider.js"

export const useKeycloak = () => {
  return useContext(KeycloakContext)
}

export default useKeycloak
