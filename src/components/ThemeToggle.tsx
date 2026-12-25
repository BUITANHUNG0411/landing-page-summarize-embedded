import { Moon, Sun } from "lucide-react";

import { Button } from "@/components/ui/button";
import { setTheme, useTheme } from "@/lib/prefs";
import { ui } from "@/lib/strings";

/** Switches between the light and the dark token set. */
export function ThemeToggle() {
  const theme = useTheme();
  const next = theme === "dark" ? "light" : "dark";

  return (
    <Button
      variant="outline"
      size="icon-lg"
      aria-label={next === "dark" ? ui.toDark : ui.toLight}
      title={next === "dark" ? ui.toDark : ui.toLight}
      onClick={() => setTheme(next)}
    >
      {theme === "dark" ? <Sun aria-hidden="true" /> : <Moon aria-hidden="true" />}
    </Button>
  );
}
