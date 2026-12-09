import { describe, expect, it } from "vitest";
import { errorText } from "./errors.js";

describe("errorText", () => {
  it("formats errors with their stack", () => {
    const error = new Error("boom");
    const text = errorText(error);
    expect(text).toContain("Error: boom");
    expect(text).toContain("at ");
  });

  it("keeps plain strings", () => {
    expect(errorText("failed")).toBe("failed");
  });

  it("dumps non-Error objects instead of showing [object Object]", () => {
    const text = errorText({ status: 500, message: "Overpass error" });
    expect(text).toContain("Object");
    expect(text).toContain('"status": 500');
    expect(text).toContain("Overpass error");
  });

  it("includes the name and message of DOMExceptions", () => {
    const text = errorText(new DOMException("queued", "AbortError"));
    expect(text).toContain("DOMException");
    expect(text).toContain("queued");
  });

  it("handles null and undefined", () => {
    expect(errorText(null)).toBe("null");
    expect(errorText(undefined)).toBe("undefined");
  });
});
