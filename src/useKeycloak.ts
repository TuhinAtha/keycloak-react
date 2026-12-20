import { useContext } from "react"
import { KeycloakContext } from "./KeyCloakProvider"

export const useKeycloak = () => {
  return useContext(KeycloakContext)
}

export default useKeycloak
