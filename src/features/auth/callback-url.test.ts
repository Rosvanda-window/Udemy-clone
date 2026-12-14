import { describe, expect, it } from "vitest";

import { safeCallbackPath } from "./callback-url";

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
