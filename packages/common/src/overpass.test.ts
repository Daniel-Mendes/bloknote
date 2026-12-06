import { afterEach, describe, expect, test } from "bun:test";
import { overpassChApiKey, overpassInstances, tryOverpassInstances } from "./overpass.ts";

const ENV_KEYS = ["OVERPASS_CH_API_KEY", "VITE_OVERPASS_CH_API_KEY"] as const;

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

  test("overpass.ch is only proposed for queries within the free plan", () => {
    process.env.OVERPASS_CH_API_KEY = "secret-key";
    const names = (query: string) => overpassInstances(query).map((instance) => instance.name);
    expect(names("[out:json][timeout:60];node(1);out;")).toEqual([
      "overpass.ch",
      "overpass-api.de",
      "private.coffee",
    ]);
    expect(names("[out:json][timeout:600];nwr[\"sport\"=\"climbing\"];out;")).toEqual([
      "overpass-api.de",
      "private.coffee",
    ]);
    expect(names("[out:json][timeout:60][maxsize:1024];node(1);out;")).toEqual([
      "overpass-api.de",
      "private.coffee",
    ]);
    // Without a declared timeout (defaults to 60 s) or without a query at all, overpass.ch is proposed
    expect(names("node(1);out;")).toContain("overpass.ch");
    expect(overpassInstances().map((instance) => instance.name)).toContain("overpass.ch");
  });
});
