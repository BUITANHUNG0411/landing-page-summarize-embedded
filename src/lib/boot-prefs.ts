/**
 * Restores theme and motion before the first paint, so nothing flashes.
 * Inlined into the <head> of every page: BaseLayout.astro (home, styleguide,
 * 404) and the Starlight ThemeProvider override (lesson and chapter pages).
 * The theme is set twice: the `dark` class drives the site's tokens, and
 * `data-theme` drives Starlight's own styles. Runs again after a view
 * transition, which replaces the html attributes.
 */
export const bootPrefsScript = `(function () {
  function stored(key) {
    try {
      return localStorage.getItem(key);
    } catch (error) {
      return null;
    }
  }
  function applyPrefs() {
    var root = document.documentElement;
    var theme = stored("stm32:theme");
    if (theme !== "light" && theme !== "dark") {
      theme = window.matchMedia("(prefers-color-scheme: light)").matches ? "light" : "dark";
    }
    root.classList.toggle("dark", theme === "dark");
    root.dataset.theme = theme;

    var motion = stored("stm32:motion");
    if (motion !== "on" && motion !== "off") {
      motion = window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "off" : "on";
    }
    root.dataset.motion = motion;
  }
  applyPrefs();
  document.addEventListener("astro:after-swap", applyPrefs);
})();`;
