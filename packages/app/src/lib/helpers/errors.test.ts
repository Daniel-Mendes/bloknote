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

  it("formats plain API error objects with their status and a hint", () => {
    const text = errorText({ status: 500, message: "Internal Error" });
    expect(text).toBe("API error 500: Internal Error — the server had a problem, try again later.");
  });

  it("dumps non-Error objects instead of showing [object Object]", () => {
    const text = errorText({ foo: "bar", nested: { deep: 1 } });
    expect(text).toContain('"foo": "bar"');
    expect(text).toContain('"nested"');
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
