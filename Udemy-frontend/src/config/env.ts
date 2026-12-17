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
  /** Dev only: shows a "Simulate payment" button with the real backend (payment-service must allow it too). */
  get devPaymentSimulation(): boolean {
    return optional("DEV_PAYMENT_SIMULATION", "false").toLowerCase() === "true";
  },
  get paymentServiceUrl(): string {
    return optional("PAYMENT_SERVICE_URL", "http://localhost:8084").replace(/\/$/, "");
  },
  /** Same value as INTERNAL_API_KEY in the backend. Only used for the dev payment button. */
  get internalApiKey(): string {
    return optional("INTERNAL_API_KEY", "dev-internal-api-key-change-me");
  },
  /** Public key of the Knock environment (safe for browsers). Empty = no live bell. */
  get knockPublicKey(): string {
    return optional("NEXT_PUBLIC_KNOCK_PUBLIC_API_KEY", "");
  },
  /** Channel id of the Knock "In-app feed" channel. */
  get knockFeedChannelId(): string {
    return optional("NEXT_PUBLIC_KNOCK_FEED_CHANNEL_ID", "");
  },
  get useMocks(): boolean {
    return optional("USE_MOCKS", "false").toLowerCase() === "true";
  },
};
