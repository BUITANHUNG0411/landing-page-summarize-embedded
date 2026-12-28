/**
 * Reader preferences: theme and motion. They live as attributes on <html> so
 * CSS can react without JavaScript, and are mirrored into localStorage. The
 * inline boot script in BaseLayout.astro restores them before the first paint.
 * This file pulls in no framework; the React hooks live in use-prefs.ts.
 */
export type Theme = "light" | "dark";

export const STORAGE_KEY = {
  theme: "stm32:theme",
  motion: "stm32:motion",
} as const;

const CHANGE_EVENT = "prefs:change";

function remember(key: string, value: string): void {
  try {
    localStorage.setItem(key, value);
  } catch {
    // Private mode or a full quota: the choice simply does not survive a reload.
  }
}

function announce(): void {
  window.dispatchEvent(new Event(CHANGE_EVENT));
}

/** Used by the React hooks in src/lib/use-prefs.ts. */
export function subscribe(onChange: () => void): () => void {
  window.addEventListener(CHANGE_EVENT, onChange);
  return () => window.removeEventListener(CHANGE_EVENT, onChange);
}

export function getTheme(): Theme {
  return document.documentElement.classList.contains("dark") ? "dark" : "light";
}

export function setTheme(theme: Theme): void {
  document.documentElement.classList.toggle("dark", theme === "dark");
  // Starlight's own styles follow this attribute (lesson and chapter pages).
  document.documentElement.dataset.theme = theme;
  remember(STORAGE_KEY.theme, theme);
  announce();
}

export function getMotionEnabled(): boolean {
  return document.documentElement.dataset.motion !== "off";
}

export function setMotionEnabled(enabled: boolean): void {
  document.documentElement.dataset.motion = enabled ? "on" : "off";
  remember(STORAGE_KEY.motion, enabled ? "on" : "off");
  announce();
}

