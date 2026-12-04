// Inner-page header in the design system. Without an image: label, title (accent word on the second line), lead.
// With an image: the same copy over a rounded photo panel. Above the fold, so it animates on paint (no JS wait).
import React from "react";
import Image from "next/image";
import { renderAccent } from "./Accent";

interface Props {
  label?: string;
  lines: string[];
  lead?: React.ReactNode;
  image?: string;
  center?: boolean;
  children?: React.ReactNode;
}

export default function PageHeader({ label, lines, lead, image, center, children }: Props) {
  let i = 0;
  const step = () => ({ "--i": i++ } as React.CSSProperties);
  const copy = (
    <>
      {label && (
        <span className={`ds-badge ${image ? "ds-frost-img" : "ds-badge--frost"} ds-enter`} style={step()}>
          {label}
        </span>
      )}
      <h1 className="ds-page-title">
        {lines.map((line, n) => (
          <span key={n} className="line ds-enter" style={step()}>
            {renderAccent(line, n > 0)}
          </span>
        ))}
      </h1>
      {lead && (
        <p className="ds-lead ds-enter" style={step()}>
          {lead}
        </p>
      )}
      {children && (
        <div className="ds-actions ds-enter" style={step()}>
          {children}
        </div>
      )}
    </>
  );

  if (image) {
    return (
      <div className="ds-container">
        <header className="ds-banner on-image">
          <Image src={image} alt="" fill priority sizes="(max-width: 1340px) 100vw, 1280px" />
          <div className="ds-banner__scrim" aria-hidden="true" />
          <div className="ds-banner__copy">{copy}</div>
        </header>
      </div>
    );
  }
  return (
    <div className="ds-container">
      <header className={`ds-page-head${center ? " ds-page-head--center" : ""}`}>{copy}</header>
    </div>
  );
}
