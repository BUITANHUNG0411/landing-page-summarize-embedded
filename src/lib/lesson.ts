/**
 * Lesson-page behaviour: the copy buttons, and the reveal of blocks as
 * they scroll into view. Delegated from the document so it keeps working after
 * a view transition replaces the page.
 */
import { animate, inView } from "motion";

import { duration, ease, stagger } from "@/lib/motion";

function motionEnabled(): boolean {
  return document.documentElement.dataset.motion !== "off";
}

const applied = new WeakSet<Element>();

function reveal(element: Element, delay = 0): void {
  if (applied.has(element)) return;
  applied.add(element);
  animate(
    element,
    { opacity: [0, 1], transform: ["translateY(20px)", "translateY(0px)"] },
    { duration: duration.base, ease: ease.out, delay },
  );
}

function setUpReveals(): void {
  if (!motionEnabled()) return;

  document.querySelectorAll("[data-reveal]").forEach((element) => {
    if (applied.has(element)) return;
    inView(element, () => reveal(element), { amount: 0.05 });
  });

  document.querySelectorAll("[data-stagger-group]").forEach((group) => {
    const children = Array.from(group.children);
    if (children.length === 0 || children.every((child) => applied.has(child))) {
      return;
    }
    inView(
      group,
      () => {
        children.forEach((child, index) =>
          reveal(child, Math.min(index, 7) * stagger),
        );
      },
      { amount: 0.1 },
    );
  });
}

/**
 * Copy a command or a code block, and say so for a moment. A `data-copy`
 * button carries its text; a `data-copy-code` button copies the code block
 * it sits in.
 */
document.addEventListener("click", async (event) => {
  const target = event.target;
  if (!(target instanceof Element)) return;
  const button = target.closest<HTMLButtonElement>("[data-copy], [data-copy-code]");
  if (!button) return;

  const text =
    button.dataset.copy ??
    button.closest(".code-block")?.querySelector("pre")?.textContent ??
    "";
  const label = button.querySelector<HTMLElement>("[data-copy-text]");
  try {
    await navigator.clipboard.writeText(text);
    if (!label) return;
    label.textContent = button.dataset.copiedLabel ?? "";
    window.setTimeout(() => {
      label.textContent = button.dataset.copyLabel ?? "";
    }, 1500);
  } catch {
    // Clipboard refused, usually because the page is not on a secure origin.
    // The command is selectable in the block either way, so nothing is lost.
  }
});

setUpReveals();
document.addEventListener("astro:page-load", setUpReveals);
window.addEventListener("prefs:change", setUpReveals);
