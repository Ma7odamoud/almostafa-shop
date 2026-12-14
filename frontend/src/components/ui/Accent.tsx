// Text helpers for the accent-word system.
// Write the accent word between asterisks in copy: "أقمشة *مختارة*". Only one accent word per heading.
import React from "react";

export function renderAccent(text: string, ornament = false): React.ReactNode {
  const parts = text.split(/\*(.+?)\*/);
  if (parts.length === 1) return text;
  return parts.map((part, i) =>
    i % 2 === 1 ? (
      <React.Fragment key={i}>
        {ornament && (
          <span className="accent-ornament" aria-hidden="true">
            ✦
          </span>
        )}
        <span className="accent-word">{part}</span>
      </React.Fragment>
    ) : (
      <React.Fragment key={i}>{part}</React.Fragment>
    ),
  );
}

/** A section heading of up to two lines; the accent word (marked with *…*) belongs on the second line. */
export function SectionTitle({
  lines,
  as: Tag = "h2",
  className = "",
  id,
  enter = false,
}: {
  lines: string[];
  as?: "h1" | "h2" | "h3";
  className?: string;
  id?: string;
  /** Above-the-fold headings animate on paint instead of waiting for scroll. */
  enter?: boolean;
}) {
  return (
    <Tag id={id} className={`ds-section-title ${className}`}>
      {lines.map((line, i) => (
        <span
          key={i}
          className={`line${enter ? " ds-enter" : ""}`}
          data-reveal={enter ? undefined : ""}
          style={{ "--i": i } as React.CSSProperties}
        >
          {renderAccent(line, true)}
        </span>
      ))}
    </Tag>
  );
}

/**
 * A sentence revealed word by word on scroll (story and message blocks only — at most two per page).
 * With reduced motion it is plain text.
 */
export function WordReveal({ text, className = "", as: Tag = "p" }: { text: string; className?: string; as?: "p" | "div" }) {
  const tokens = text.split(/(\*.+?\*)|\s+/).filter(Boolean);
  let w = 0;
  const out: React.ReactNode[] = [];
  tokens.forEach((tok, i) => {
    const isAccent = /^\*.+\*$/.test(tok);
    const words = isAccent ? [tok.slice(1, -1)] : [tok];
    words.forEach((word) => {
      out.push(
        <span key={`${i}-${word}`} className={`w${isAccent ? " accent-word" : ""}`} style={{ "--w": w++ } as React.CSSProperties}>
          {word}
        </span>,
      );
      out.push(" ");
    });
  });
  return <Tag className={`ds-words ${className}`}>{out}</Tag>;
}
