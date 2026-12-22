"use client";
// Editable meters stepper: supports -/+ buttons AND direct keyboard typing (including Arabic-Indic digits).
import React, { useEffect, useState } from "react";
import { MinusIcon, PlusIcon } from "@/components/ui/Icons";

interface Props {
  value: number;
  onChange: (meters: number) => void;
  locale: "ar" | "en";
  min?: number;
  max?: number;
  step?: number;
  compact?: boolean;
  ariaLabelledBy?: string;
}

function normalizeNumberInput(raw: string): string {
  return raw
    .replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x0660))
    .replace(/[۰-۹]/g, (d) => String(d.charCodeAt(0) - 0x06f0))
    .replace(/[٫,]/g, ".")
    .replace(/[^0-9.]/g, "")
    .replace(/(\..*)\./g, "$1");
}

function clampMeters(n: number, min: number, max: number): number {
  const clamped = Math.min(max, Math.max(min, n));
  return +clamped.toFixed(2);
}

export default function MetersStepper({
  value,
  onChange,
  locale,
  min = 0.5,
  max = 500,
  step = 0.5,
  compact = false,
  ariaLabelledBy,
}: Props) {
  const isAr = locale === "ar";
  const [draft, setDraft] = useState(() => String(value));
  const [focused, setFocused] = useState(false);

  // Sync draft when external controls (garment/size pills or +/-) change value while not actively editing.
  useEffect(() => {
    if (!focused) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setDraft(String(value));
    }
  }, [value, focused]);

  function commit(raw: string) {
    const cleaned = normalizeNumberInput(raw);
    const parsed = parseFloat(cleaned);
    if (!Number.isFinite(parsed)) {
      setDraft(String(value));
      return;
    }
    const next = clampMeters(parsed, min, max);
    onChange(next);
    setDraft(String(next));
  }

  function stepBy(delta: number) {
    const next = clampMeters(value + delta, min, max);
    onChange(next);
    setDraft(String(next));
  }

  const iconSize = compact ? 14 : 15;

  return (
    <div
      className={`ds-stepper${compact ? " ds-stepper--compact" : ""}`}
      role="group"
      aria-labelledby={ariaLabelledBy}
    >
      <button
        type="button"
        className="ds-icon-btn"
        onClick={() => stepBy(-step)}
        disabled={value <= min}
        aria-label={isAr ? "تقليل الكمية" : "Decrease quantity"}
      >
        <MinusIcon size={iconSize} />
      </button>

      <div className="ds-stepper__value">
        <input
          type="text"
          inputMode="decimal"
          dir="ltr"
          value={draft}
          className="ds-stepper__input"
          aria-label={isAr ? "الكمية بالأمتار" : "Quantity in metres"}
          onFocus={(e) => {
            setFocused(true);
            e.currentTarget.select();
          }}
          onChange={(e) => {
            const cleaned = normalizeNumberInput(e.target.value);
            setDraft(cleaned);
            const parsed = parseFloat(cleaned);
            if (Number.isFinite(parsed) && parsed >= min && parsed <= max) {
              onChange(+parsed.toFixed(2));
            }
          }}
          onBlur={() => {
            setFocused(false);
            commit(draft);
          }}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.currentTarget.blur();
            } else if (e.key === "ArrowUp") {
              e.preventDefault();
              stepBy(step);
            } else if (e.key === "ArrowDown") {
              e.preventDefault();
              stepBy(-step);
            }
          }}
        />
        <span className="ds-stepper__unit" aria-hidden="true">
          {isAr ? "م" : "m"}
        </span>
      </div>

      <button
        type="button"
        className="ds-icon-btn"
        onClick={() => stepBy(step)}
        disabled={value >= max}
        aria-label={isAr ? "زيادة الكمية" : "Increase quantity"}
      >
        <PlusIcon size={iconSize} />
      </button>
    </div>
  );
}
