"use client";
// Side drawer that opens from the inline-end side (left in Arabic, right in English).
// Backdrop fades in, Escape or a tap outside closes it, focus is trapped inside while open and returns to the
// element that opened it. Always mounted so it can animate out; `inert` keeps it out of reach while closed.
import React, { useEffect, useRef } from "react";
import { XIcon } from "@/components/ui/Icons";

const FOCUSABLE =
  'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

interface Props {
  open: boolean;
  onClose: () => void;
  title: React.ReactNode;
  closeLabel: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
  /** Element to return focus to; defaults to whatever had focus when the drawer opened. */
  returnFocusTo?: HTMLElement | null;
  id?: string;
}

export default function Drawer({ open, onClose, title, closeLabel, children, footer, returnFocusTo, id }: Props) {
  const panelRef = useRef<HTMLDivElement>(null);
  const lastFocus = useRef<HTMLElement | null>(null);
  const titleId = `${id ?? "drawer"}-title`;
  // Latest callbacks without re-running the open/close effect (which would steal focus).
  const onCloseRef = useRef(onClose);
  const returnRef = useRef(returnFocusTo);
  useEffect(() => {
    onCloseRef.current = onClose;
    returnRef.current = returnFocusTo;
  });

  useEffect(() => {
    if (!open) return;
    lastFocus.current = returnRef.current ?? (document.activeElement as HTMLElement | null);
    const panel = panelRef.current;
    const html = document.documentElement;
    const prevOverflow = html.style.overflow;
    html.style.overflow = "hidden";

    // Focus the first control once the panel is visible.
    const t = window.setTimeout(() => {
      const first = panel?.querySelector<HTMLElement>(FOCUSABLE);
      (first ?? panel)?.focus({ preventScroll: true });
    }, 30);

    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") {
        e.preventDefault();
        onCloseRef.current();
        return;
      }
      if (e.key !== "Tab" || !panel) return;
      const items = Array.from(panel.querySelectorAll<HTMLElement>(FOCUSABLE)).filter((el) => el.offsetParent !== null);
      if (items.length === 0) return;
      const first = items[0];
      const last = items[items.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    }
    document.addEventListener("keydown", onKey);
    return () => {
      window.clearTimeout(t);
      document.removeEventListener("keydown", onKey);
      html.style.overflow = prevOverflow;
      lastFocus.current?.focus?.({ preventScroll: true });
    };
  }, [open]);

  return (
    <div className={`ds-drawer${open ? " is-open" : ""}`} inert={!open} aria-hidden={!open}>
      <div className="ds-drawer__backdrop" onClick={onClose} />
      <div
        ref={panelRef}
        id={id}
        className="ds-drawer__panel"
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
      >
        <div className="ds-drawer__head">
          <h2 id={titleId} className="ds-section-title" style={{ fontSize: 24, lineHeight: 1.2 }}>
            {title}
          </h2>
          <button type="button" className="ds-icon-btn ds-icon-btn--outline" onClick={onClose} aria-label={closeLabel}>
            <XIcon size={18} />
          </button>
        </div>
        <div className="ds-drawer__body">{children}</div>
        {footer && <div className="ds-drawer__foot">{footer}</div>}
      </div>
    </div>
  );
}
