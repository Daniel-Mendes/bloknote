import { afterEach, beforeEach, describe, expect, test } from "bun:test";
import { overpassChApiKey, overpassInstances, tryOverpassInstances } from "./overpass.ts";

const ENV_KEYS = ["OVERPASS_CH_API_KEY", "VITE_OVERPASS_CH_API_KEY"] as const;

// CI exports the real key to the whole test job (deploy.yml job env): it must not leak into the
// tests that describe the no-key behavior.
beforeEach(() => {
  for (const key of ENV_KEYS) delete process.env[key];
});

afterEach(() => {
  for (const key of ENV_KEYS) delete process.env[key];
});

describe("overpass instances", () => {
  test("without a key: official instance first, private.coffee as the last fallback", () => {
    expect(overpassInstances().map((instance) => instance.name)).toEqual(["overpass-api.de", "private.coffee"]);
  });

  test("with a key: overpass.ch first, official second, private.coffee last", () => {
    process.env.OVERPASS_CH_API_KEY = "secret-key";
    const instances = overpassInstances();
    expect(instances.map((instance) => instance.name)).toEqual(["overpass.ch", "overpass-api.de", "private.coffee"]);
    expect(instances[0]).toEqual({
      name: "overpass.ch",
      endpoint: "https://api.overpass.ch/v1/secret-key/interpreter",
    });
  });

  test("an empty key is ignored", () => {
    process.env.VITE_OVERPASS_CH_API_KEY = "";
    expect(overpassChApiKey()).toBe("");
    expect(overpassInstances().map((instance) => instance.name)).toEqual(["overpass-api.de", "private.coffee"]);
  });

  test("instance names never contain the key", () => {
    process.env.OVERPASS_CH_API_KEY = "secret-key";
    for (const instance of overpassInstances()) {
      expect(instance.name).not.toContain("secret-key");
    }
  });

  test("onInstanceUsed reports each tried instance, in order", async () => {
    const tried: string[] = [];
    const result = await tryOverpassInstances(
      async (endpoint) => {
        if (!endpoint.includes("private.coffee")) throw new Error("down");
        return "ok";
      },
      { onInstanceUsed: (name) => tried.push(name) },
    );
    expect(result).toBe("ok");
    expect(tried).toEqual(["overpass-api.de", "private.coffee"]);
  });

  test("onInstanceUsed with a key: overpass.ch is tried first, then the fallbacks", async () => {
    process.env.OVERPASS_CH_API_KEY = "secret-key";
    const tried: string[] = [];
    const result = await tryOverpassInstances(
      async (endpoint) => {
        if (!endpoint.includes("private.coffee")) throw new Error("down");
        return "ok";
      },
      { onInstanceUsed: (name) => tried.push(name) },
    );
    expect(result).toBe("ok");
    expect(tried).toEqual(["overpass.ch", "overpass-api.de", "private.coffee"]);
  });

  test("overpass.ch can be excluded for queries known to exceed its plan", () => {
    process.env.OVERPASS_CH_API_KEY = "secret-key";
    expect(overpassInstances().map((instance) => instance.name)).toContain("overpass.ch");
    expect(overpassInstances(false).map((instance) => instance.name)).not.toContain("overpass.ch");
  });
});
