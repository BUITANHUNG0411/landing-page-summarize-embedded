/**
 * The theme and motion buttons. They are plain HTML, so no page has to load a
 * framework for them. Clicks are delegated from the document, which means the
 * buttons keep working after a view transition replaces them.
 */
import {
  getMotionEnabled,
  getTheme,
  setMotionEnabled,
  setTheme,
} from "@/lib/prefs";
import { ui } from "@/lib/strings";

function sync(): void {
  const motionOn = getMotionEnabled();
  document
    .querySelectorAll<HTMLButtonElement>("[data-motion-toggle]")
    .forEach((button) => {
      button.setAttribute("aria-pressed", String(!motionOn));
      button.title = motionOn ? ui.motionOff : ui.motionOn;
    });

  const dark = getTheme() === "dark";
  document
    .querySelectorAll<HTMLButtonElement>("[data-theme-toggle]")
    .forEach((button) => {
      button.setAttribute("aria-pressed", String(dark));
      button.title = dark ? ui.toLight : ui.toDark;
    });
}

document.addEventListener("click", (event) => {
  const target = event.target;
  if (!(target instanceof Element)) return;

  if (target.closest("[data-theme-toggle]")) {
    setTheme(getTheme() === "dark" ? "light" : "dark");
  } else if (target.closest("[data-motion-toggle]")) {
    setMotionEnabled(!getMotionEnabled());
  }
});

window.addEventListener("prefs:change", sync);
document.addEventListener("astro:page-load", sync);
sync();
