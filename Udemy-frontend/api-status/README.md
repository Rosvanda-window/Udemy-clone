# API status

`status.json` lists every API the frontend uses and whether it is `mocked` (data from `src/mocks/`, `USE_MOCKS=true`) or `live` (through the gateway at `API_GATEWAY_URL`).

Switch an entry to `live` in the same ticket that connects the feature's `api.ts` to the gateway. Auth is not listed: `AUTH_MODE` chooses between local test accounts (`mock`) and Keycloak.

As of T0.4 every API is `mocked`.
