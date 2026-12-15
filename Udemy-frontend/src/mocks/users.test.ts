import { describe, expect, it } from "vitest";

import { findUserById, syncKeycloakUser } from "./users";

describe("syncKeycloakUser", () => {
  const input = { id: "kc-1", name: "Sok Dara", email: "Sok@Example.com" };

  it("creates the record once, keeps an edited name and follows Keycloak roles", () => {
    syncKeycloakUser({ ...input, roles: ["LEARNER"] }).name = "Dara";
    syncKeycloakUser({ ...input, roles: ["LEARNER", "INSTRUCTOR"] });

    expect(findUserById("kc-1")).toMatchObject({
      name: "Dara",
      email: "sok@example.com",
      roles: ["LEARNER", "INSTRUCTOR"],
    });
  });
});
