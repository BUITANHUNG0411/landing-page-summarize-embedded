/** The React side of src/lib/prefs.ts, for components that are islands. */
import { useSyncExternalStore } from "react";

import { getMotionEnabled, getTheme, subscribe, type Theme } from "@/lib/prefs";

export function useTheme(): Theme {
  return useSyncExternalStore(subscribe, getTheme, () => "dark" as Theme);
}

/**
 * False while rendering on the server, so the markup Astro ships is already the
 * finished state of every effect. JavaScript only adds the movement on top.
 */
export function useMotionEnabled(): boolean {
  return useSyncExternalStore(subscribe, getMotionEnabled, () => false);
}
