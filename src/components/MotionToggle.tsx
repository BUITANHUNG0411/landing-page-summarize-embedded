import { Zap, ZapOff } from "lucide-react";

import { Button } from "@/components/ui/button";
import { setMotionEnabled, useMotionEnabled } from "@/lib/prefs";
import { ui } from "@/lib/strings";

/**
 * Turns every animation off. Defaults to the operating-system setting; the
 * choice is kept in localStorage.
 */
export function MotionToggle() {
  const enabled = useMotionEnabled();
  const label = enabled ? ui.motionOff : ui.motionOn;

  return (
    <Button
      variant="outline"
      size="icon-lg"
      aria-pressed={!enabled}
      aria-label={label}
      title={label}
      onClick={() => setMotionEnabled(!enabled)}
    >
      {enabled ? <Zap aria-hidden="true" /> : <ZapOff aria-hidden="true" />}
    </Button>
  );
}
