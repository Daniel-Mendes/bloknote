import { describe, expect, it } from "vitest";
import { atprotoReturnPath } from "./atproto-return.js";

describe("atprotoReturnPath", () => {
  const origin = "https://bloknote.test";

  it("preserves the initiating route", () => {
    expect(atprotoReturnPath(`${origin}/bloknote/world/europe/france?tab=map`, origin)).toBe(
      "/bloknote/world/europe/france?tab=map",
    );
  });

  it("marks logins initiated from the ticking UI", () => {
    expect(atprotoReturnPath(`${origin}/bloknote/world/europe/france?id=node-1`, origin, true)).toBe(
      "/bloknote/world/europe/france?id=node-1&ticking=1",
    );
  });

  it("rejects off-origin redirects", () => {
    expect(atprotoReturnPath("https://example.com/account", origin)).toBeUndefined();
  });
});
