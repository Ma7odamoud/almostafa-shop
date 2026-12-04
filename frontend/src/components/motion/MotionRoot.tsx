"use client";
// One IntersectionObserver for the whole site. Any element with `data-reveal` (or the `.ds-words` class) gets
// `.is-in` once, the first time 18% of it is visible. Inside a `data-stagger` container, revealed children get an
// index (--i) in reading order so they cascade 70ms apart; from the 7th item on they all share the last step.
// No animation library: the transitions themselves live in styles/design-system.css.
import { useEffect } from "react";
import { usePathname } from "next/navigation";

const SELECTOR = "[data-reveal]:not(.is-in), .ds-words:not(.is-in)";
const MAX_STAGGER = 6;

function indexStaggerGroups(root: ParentNode) {
  root.querySelectorAll<HTMLElement>("[data-stagger]").forEach((group) => {
    const items = Array.from(group.querySelectorAll<HTMLElement>("[data-reveal]")).filter(
      (el) => el.closest("[data-stagger]") === group,
    );
    items.forEach((el, i) => {
      if (!el.style.getPropertyValue("--i")) el.style.setProperty("--i", String(Math.min(i, MAX_STAGGER)));
    });
  });
}

export default function MotionRoot() {
  const pathname = usePathname();

  useEffect(() => {
    if (typeof IntersectionObserver === "undefined") {
      document.documentElement.classList.remove("motion-ok");
      return;
    }
    const io = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          entry.target.classList.add("is-in");
          io.unobserve(entry.target);
        }
      },
      { threshold: 0.18, rootMargin: "0px 0px -4% 0px" },
    );

    // A stagger group reveals all its items together when the group itself enters (items scrolled sideways in a
    // carousel are otherwise never "visible"); each item still waits its --i step.
    const groupIO = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          entry.target.querySelectorAll("[data-reveal]:not(.is-in)").forEach((el) => {
            if (el.closest("[data-stagger]") === entry.target) {
              el.classList.add("is-in");
              io.unobserve(el);
            }
          });
          groupIO.unobserve(entry.target);
        }
      },
      { threshold: 0.12 },
    );

    const scan = () => {
      indexStaggerGroups(document);
      document.querySelectorAll(SELECTOR).forEach((el) => io.observe(el));
      document.querySelectorAll("[data-stagger]").forEach((g) => {
        if (g.querySelector("[data-reveal]:not(.is-in)")) groupIO.observe(g);
      });
    };
    scan();

    // Content rendered later (client lists, view changes) is picked up too.
    let queued = false;
    const mo = new MutationObserver(() => {
      if (queued) return;
      queued = true;
      requestAnimationFrame(() => {
        queued = false;
        scan();
      });
    });
    mo.observe(document.body, { childList: true, subtree: true });

    return () => {
      io.disconnect();
      groupIO.disconnect();
      mo.disconnect();
    };
  }, [pathname]);

  return null;
}
