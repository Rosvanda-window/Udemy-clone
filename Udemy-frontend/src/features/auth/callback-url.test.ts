import { describe, expect, it } from "vitest";

import { landingPath, safeCallbackPath } from "./callback-url";

describe("safeCallbackPath", () => {
  it("keeps same-site paths", () => {
    expect(safeCallbackPath("/course/abc?tab=1")).toBe("/course/abc?tab=1");
  });

  it.each([
    null,
    "",
    "https://evil.example",
    "//evil.example",
    "/.//evil.example",
    "/\\evil.example",
    "javascript:alert(1)",
  ])("sends %s home", (raw) => {
    expect(safeCallbackPath(raw)).toBe("/");
  });
});

describe("landingPath", () => {
  it.each(["/", "/course/abc", "/cart", "/administrator"])(
    "sends an admin from %s to /admin",
    (path) => {
      expect(landingPath(["LEARNER", "ADMIN"], path)).toBe("/admin");
    },
  );

  it("keeps the admin page an admin asked for", () => {
    expect(landingPath(["ADMIN"], "/admin/orders?page=2")).toBe("/admin/orders?page=2");
  });

  it("leaves everyone else where they were going", () => {
    expect(landingPath(["LEARNER"], "/cart")).toBe("/cart");
    expect(landingPath(["LEARNER", "INSTRUCTOR"], "/")).toBe("/");
  });
});
