# API status

`status.json` lists every API the frontend uses and whether it is `mocked` (data from `src/mocks/`, `USE_MOCKS=true`) or `live` (through the gateway at `API_GATEWAY_URL`).

Switch an entry to `live` in the same ticket that connects the feature's `api.ts` to the gateway. Auth is not listed: `AUTH_MODE` chooses between local test accounts (`mock`) and Keycloak.

`both` means the feature works either way: `USE_MOCKS=true` keeps using `src/mocks/`,
and `USE_MOCKS=false` sends every call to the gateway. The live code of a feature sits
next to its `api.ts`, in `live.ts`.

Still `mocked` in both modes: uploads (needs S3 and Mux), the notification bell
(no backend) and the certificate PDF (built by this app).
