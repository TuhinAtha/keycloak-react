import { useContext } from "react";
import { KeycloakContext } from "./KeyCloakProvider";
export var useKeycloak = function () {
    return useContext(KeycloakContext);
};
export default useKeycloak;
