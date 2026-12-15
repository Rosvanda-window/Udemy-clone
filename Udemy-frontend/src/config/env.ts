/**
 * Server-side environment access. Never import this from a Client Component:
 * only NEXT_PUBLIC_* values are available in the browser.
 */
function required(name: string): string {
  const value = process.env[name];
  if (!value) {
    throw new Error(`Missing environment variable ${name}. See Udemy-frontend/.env.example.`);
  }
  return value;
}

function optional(name: string, fallback: string): string {
  const value = process.env[name];
  return value && value.length > 0 ? value : fallback;
}

export const env = {
  get authUrl(): string {
    return optional("AUTH_URL", "http://localhost:3000").replace(/\/$/, "");
  },
  get keycloakIssuer(): string {
    return required("AUTH_KEYCLOAK_ISSUER").replace(/\/$/, "");
  },
  get keycloakClientId(): string {
    return required("AUTH_KEYCLOAK_ID");
  },
  get keycloakClientSecret(): string {
    return required("AUTH_KEYCLOAK_SECRET");
  },
  /** `mock` = local test accounts; anything else = Keycloak (the safe default). */
  get authMode(): "mock" | "keycloak" {
    return optional("AUTH_MODE", "keycloak").toLowerCase() === "mock" ? "mock" : "keycloak";
  },
  /** Instructor's share of the net price, in percent (mock mode; order-service owns the real value). */
  get instructorSharePercent(): number {
    return Number(optional("INSTRUCTOR_SHARE_PERCENT", "37")) || 37;
  },
  get apiGatewayUrl(): string {
    return optional("API_GATEWAY_URL", "http://localhost:8080").replace(/\/$/, "");
  },
  get useMocks(): boolean {
    return optional("USE_MOCKS", "false").toLowerCase() === "true";
  },
};
