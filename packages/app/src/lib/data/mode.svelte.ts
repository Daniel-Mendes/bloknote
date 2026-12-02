import { browser } from "$app/env";

export type ColorMode = "light" | "dark" | "system";

const storedMode = browser ? localStorage.getItem("bloknote:mode") : null;
let preferred = $state<ColorMode>(
  storedMode === "light" || storedMode === "dark" || storedMode === "system" ? storedMode : "system",
);
let system = $state<"light" | "dark" | undefined>(
  browser ? (matchMedia("(prefers-color-scheme: light)").matches ? "light" : "dark") : undefined,
);

function applyMode() {
  if (!browser) return;
  const dark = (preferred === "system" ? system : preferred) !== "light";
  document.documentElement.classList.toggle("dark", dark);
  document.documentElement.style.colorScheme = dark ? "dark" : "light";
}

if (browser) {
  matchMedia("(prefers-color-scheme: light)").addEventListener("change", (event) => {
    system = event.matches ? "light" : "dark";
    applyMode();
  });
}

export const userPrefersMode = {
  get current() {
    return preferred;
  },
};

export const mode = {
  get current(): "light" | "dark" | undefined {
    return preferred === "system" ? system : preferred;
  },
};

export function setMode(value: ColorMode) {
  preferred = value;
  localStorage.setItem("bloknote:mode", value);
  applyMode();
}
