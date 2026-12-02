import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  WEATHER_CACHE_KEY,
  WEATHER_CACHE_MAX_AGE,
  loadWeather,
  readWeatherCache,
  weatherUrl,
} from "./weather.js";

const forecast = {
  timezone: "Europe/Paris",
  hourly: {
    time: ["2026-12-03T00:00"],
    temperature_2m: [4],
    precipitation_probability: [20],
    precipitation: [0],
    weather_code: [2],
    wind_speed_10m: [8],
  },
  daily: {
    time: ["2026-12-02", "2026-12-03"],
    weather_code: [3, 2],
    temperature_2m_max: [8, 9],
    temperature_2m_min: [2, 3],
    precipitation_probability_max: [30, 20],
    precipitation_sum: [0.4, 0],
  },
};

describe("weather", () => {
  const values = new Map<string, string>();

  beforeEach(() => {
    vi.stubGlobal("localStorage", {
      getItem: (key: string) => values.get(key) ?? null,
      setItem: (key: string, value: string) => values.set(key, value),
      removeItem: (key: string) => values.delete(key),
    });
    vi.stubGlobal("navigator", { onLine: true });
  });

  afterEach(() => {
    values.clear();
    vi.unstubAllGlobals();
  });

  it("builds the Open-Meteo request", () => {
    const url = weatherUrl({ lat: 46.5, lon: 7.5 });
    expect(url.origin + url.pathname).toBe("https://api.open-meteo.com/v1/forecast");
    expect(url.searchParams.get("timezone")).toBe("auto");
    expect(url.searchParams.get("forecast_days")).toBe("7");
    expect(url.searchParams.get("hourly")).toContain("weather_code");
  });

  it("removes stale cached data", () => {
    values.set(
      WEATHER_CACHE_KEY,
      JSON.stringify({
        coordinates: { lat: 46.5, lon: 7.5 },
        fetchedAt: 10,
        forecast,
      }),
    );

    expect(readWeatherCache({ lat: 46.5, lon: 7.5 }, 10 + WEATHER_CACHE_MAX_AGE)).toBeUndefined();
    expect(values.has(WEATHER_CACHE_KEY)).toBe(false);
  });

  it("uses a recent cache while offline", async () => {
    values.set(
      WEATHER_CACHE_KEY,
      JSON.stringify({
        coordinates: { lat: 46.5, lon: 7.5 },
        fetchedAt: Date.now(),
        forecast,
      }),
    );
    vi.stubGlobal("navigator", { onLine: false });

    const result = await loadWeather({ lat: 46.5, lon: 7.5 });

    expect(result?.cached).toBe(true);
    expect(result?.forecast.timezone).toBe("Europe/Paris");
  });

  it("falls back to the cache when refreshing fails", async () => {
    values.set(
      WEATHER_CACHE_KEY,
      JSON.stringify({
        coordinates: { lat: 46.5, lon: 7.5 },
        fetchedAt: Date.now() - 60_000,
        forecast,
      }),
    );
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("offline")));

    const result = await loadWeather({ lat: 46.5, lon: 7.5 });

    expect(result?.cached).toBe(true);
  });
});
