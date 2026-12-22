// Admin fabric form — edits how a fabric looks on the website.
// Price, stock, category and whether it is listed come from the shop system and are read-only here.
"use client";
import React, { useState, useRef, useEffect } from "react";
import { useLang } from "@/lib/preferences/preferences";
import { t } from "@/lib/i18n";
import { adminService, type AdminFabric, type SystemFabric } from "@/features/admin/services/admin";
import { errorMessage, ApiError } from "@/lib/api/errors";

type FabricFormState = Omit<AdminFabric, "id" | "updatedAt" | "system" | "listed" | "waitingForStock">;

// Codes must match the backend's FabricTaxonomy.Seasons.
const SEASONS = [
  { value: "all-season", ar: "طوال العام", en: "All Seasons" },
  { value: "spring-summer", ar: "ربيعي / صيفي", en: "Spring / Summer" },
  { value: "autumn-winter", ar: "خريفي / شتوي", en: "Autumn / Winter" },
];

/** "" -> null so an empty input means "not specified". */
function toNumberOrNull(value: string): number | null {
  return value.trim() === "" ? null : Number(value);
}

const PATTERNS = [
  { value: "plain", ar: "سادة", en: "Plain" },
  { value: "checks", ar: "مربعات", en: "Checks" },
  { value: "stripes", ar: "خطوط", en: "Stripes" },
  { value: "other", ar: "أنماط أخرى", en: "Other Patterns" },
];

interface Props {
  fabric: AdminFabric;
  onCancel: () => void;
  onSaved: () => void;
}

export default function FabricForm({ fabric, onCancel, onSaved }: Props) {
  const { locale } = useLang();

  const [form, setForm] = useState<FabricFormState>(fabric);
  const [system, setSystem] = useState(fabric.system);
  const [linkSearch, setLinkSearch] = useState("");
  const [candidates, setCandidates] = useState<SystemFabric[]>([]);
  const [linking, setLinking] = useState(false);
  const [saving, setSaving] = useState(false);
  const [uploadingIdx, setUploadingIdx] = useState<number | null>(null);
  const [error, setError] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);

  function set<K extends keyof typeof form>(key: K, value: typeof form[K]) {
    setForm((f) => ({ ...f, [key]: value }));
  }

  async function uploadPhoto() {
    const file = fileRef.current?.files?.[0];
    if (!file) return;
    setError("");
    setUploadingIdx(-1);
    try {
      const { url } = await adminService.uploadImage(file);
      set("photos", [...form.photos, { src: url, alt: file.name }]);
    } catch (err) {
      setError(errorMessage(err, locale));
    } finally {
      setUploadingIdx(null);
      if (fileRef.current) fileRef.current.value = "";
    }
  }

  useEffect(() => {
    let cancelled = false;
    const timer = setTimeout(() => {
      adminService.listSystemFabrics(linkSearch || undefined)
        .then((list) => { if (!cancelled) setCandidates(list); })
        .catch(() => { if (!cancelled) setCandidates([]); });
    }, 250);
    return () => { cancelled = true; clearTimeout(timer); };
  }, [linkSearch]);

  async function link(systemFabricId: number | null) {
    if (systemFabricId === null && !confirm("Unlink this fabric from the shop system? It will disappear from the website.")) return;
    setError("");
    setLinking(true);
    try {
      const updated = await adminService.link(fabric.id, systemFabricId);
      setSystem(updated.system);
    } catch (err) {
      setError(errorMessage(err, locale));
    } finally {
      setLinking(false);
    }
  }

  function removePhoto(i: number) {
    set("photos", form.photos.filter((_, idx) => idx !== i));
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    if (!form.nameEn.trim() && !form.nameAr.trim()) {
      setError("Please provide at least a name in English or Arabic.");
      return;
    }
    setSaving(true);
    // Pattern labels are owned by the backend; only the code is sent.
    const payload = {
      nameAr: form.nameAr, nameEn: form.nameEn,
      descriptionAr: form.descriptionAr, descriptionEn: form.descriptionEn,
      color: form.color, colorLabel: form.colorLabel,
      material: form.material, materialLabel: form.materialLabel,
      pattern: form.pattern,
      photos: form.photos,
      compositionAr: form.compositionAr, compositionEn: form.compositionEn,
      widthCm: form.widthCm, weightGsm: form.weightGsm, season: form.season,
      careAr: form.careAr, careEn: form.careEn,
    };
    try {
      await adminService.updateDisplay(fabric.id, payload);
      onSaved();
    } catch (err) {
      const fieldErrors = err instanceof ApiError ? Object.values(err.fieldErrors).flat() : [];
      setError(fieldErrors.length > 0 ? fieldErrors.join(" ") : errorMessage(err, locale));
    } finally {
      setSaving(false);
    }
  }


  return (
    <div style={{ maxWidth: 800, margin: "0 auto", padding: "2rem 1.5rem" }}>
      <div className="admin-badge" style={{ marginBottom: "1rem" }}>🔒 Admin — Not public</div>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "1.5rem" }}>
        <h1 style={{ color: "var(--fg)", fontSize: "1.4rem", fontWeight: 400 }}>
          {`${t(locale, "adminEdit")}: ${form.nameEn || form.nameAr}`}
        </h1>
        <button onClick={onCancel} style={outlineBtn}>{t(locale, "adminCancel")}</button>
      </div>

      <form onSubmit={handleSave} style={{ display: "flex", flexDirection: "column", gap: "1.5rem" }}>
        {/* Names */}
        <Section label="Names">
          <Row>
            <Field label="Name (English)" value={form.nameEn} onChange={(v) => set("nameEn", v)} />
            <Field label="الاسم بالعربية" value={form.nameAr} onChange={(v) => set("nameAr", v)} dir="rtl" />
          </Row>
        </Section>

        {/* Descriptions */}
        <Section label="Descriptions">
          <Field label="Description (English)" value={form.descriptionEn} onChange={(v) => set("descriptionEn", v)} multiline />
          <Field label="الوصف بالعربية" value={form.descriptionAr} onChange={(v) => set("descriptionAr", v)} multiline dir="rtl" />
        </Section>

        {/* Shop system link: price, stock, category and listing are read-only here */}
        <Section label="From the shop system (read-only)">
          {system ? (
            <>
              <Row>
                <Info label="Shop fabric" value={`${system.name} (${system.sku})`} />
                <Info label="Category" value={system.typeName || "Other"} />
              </Row>
              <Row>
                <Info label="Price per metre" value={system.pricePerMeter > 0 ? `${system.pricePerMeter} EGP` : "Price on request"} />
                <Info label="Available" value={`${system.availableMeters} m`} />
              </Row>
              <Info
                label="On the website"
                value={system.listed
                  ? "Yes"
                  : system.isArchived
                    ? "No: archived in the shop system"
                    : "No: turn on \"Show on website\" for this fabric in the shop system"}
              />
              <p style={{ color: "var(--fg-muted)", fontSize: "0.78rem" }}>
                Change price, stock or category from the shop system. The website updates within seconds.
              </p>
            </>
          ) : (
            <p style={{ color: "var(--color-warning)", fontSize: "0.85rem" }}>
              Not linked to a shop fabric yet, so customers cannot see it. Pick the matching shop fabric below.
            </p>
          )}
          <div>
            <label style={labelStyle}>{system ? "Link to a different shop fabric" : "Link to a shop fabric"}</label>
            <input type="search" placeholder="Search by name or code" value={linkSearch}
              onChange={(e) => setLinkSearch(e.target.value)} style={{ ...inputStyle, marginBottom: "0.5rem" }} />
            <div style={{ maxHeight: 180, overflowY: "auto", border: "1px solid var(--border)", borderRadius: "var(--radius-sm)" }}>
              {candidates.filter((c) => c.id !== system?.id).map((c) => (
                <div key={c.id} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "0.5rem", padding: "0.4rem 0.6rem", borderBottom: "1px solid var(--border)" }}>
                  <span style={{ color: "var(--fg-body)", fontSize: "0.82rem" }}>
                    {c.name} <span style={{ color: "var(--fg-muted)" }}>· {c.sku} · {c.availableMeters} m{c.linkedFabricId ? ` · linked to ${c.linkedFabricId}` : ""}</span>
                  </span>
                  <button type="button" disabled={linking} onClick={() => link(c.id)} style={goldBtnSmall}>Link</button>
                </div>
              ))}
              {candidates.length === 0 && <p style={{ color: "var(--fg-muted)", fontSize: "0.8rem", padding: "0.5rem" }}>No shop fabrics found.</p>}
            </div>
            {system && (
              <button type="button" disabled={linking} onClick={() => link(null)} style={{ ...outlineBtn, marginTop: "0.5rem", color: "var(--color-error)", borderColor: "var(--color-error)" }}>
                Unlink
              </button>
            )}
          </div>
        </Section>

        {/* Pattern */}
        <Section label="Pattern">
          <div>
            <label style={labelStyle}>Pattern</label>
            <select value={form.pattern} onChange={(e) => {
              const p = PATTERNS.find((x) => x.value === e.target.value)!;
              set("pattern", p.value);
              set("patternLabel", { ar: p.ar, en: p.en });
            }} style={inputStyle}>
              {PATTERNS.map((p) => <option key={p.value} value={p.value}>{p.en}</option>)}
            </select>
          </div>
        </Section>

        {/* Color & Material */}
        <Section label="Colour & Material">
          <Row>
            <div>
              <Field label="Colour (e.g. navy)" value={form.color} onChange={(v) => set("color", v)} />
              <Row>
                <Field label="Label EN" value={form.colorLabel.en} onChange={(v) => set("colorLabel", { ...form.colorLabel, en: v })} />
                <Field label="التسمية AR" value={form.colorLabel.ar} onChange={(v) => set("colorLabel", { ...form.colorLabel, ar: v })} dir="rtl" />
              </Row>
            </div>
            <div>
              <Field label="Material (e.g. wool)" value={form.material} onChange={(v) => set("material", v)} />
              <Row>
                <Field label="Label EN" value={form.materialLabel.en} onChange={(v) => set("materialLabel", { ...form.materialLabel, en: v })} />
                <Field label="التسمية AR" value={form.materialLabel.ar} onChange={(v) => set("materialLabel", { ...form.materialLabel, ar: v })} dir="rtl" />
              </Row>
            </div>
          </Row>
        </Section>

        {/* Specifications — shown on the product page only when filled in */}
        <Section label="Specifications (optional — leave empty if unknown)">
          <Row>
            <Field label="Composition (e.g. 100% Wool, Super 120s)" value={form.compositionEn} onChange={(v) => set("compositionEn", v)} />
            <Field label="التركيب" value={form.compositionAr} onChange={(v) => set("compositionAr", v)} dir="rtl" />
          </Row>
          <Row>
            <div>
              <label style={labelStyle}>Width (cm)</label>
              <input type="number" min={50} max={400} step={1} value={form.widthCm ?? ""}
                onChange={(e) => set("widthCm", toNumberOrNull(e.target.value))} style={inputStyle} />
            </div>
            <div>
              <label style={labelStyle}>Weight (g per metre)</label>
              <input type="number" min={50} max={1500} step={1} value={form.weightGsm ?? ""}
                onChange={(e) => set("weightGsm", toNumberOrNull(e.target.value))} style={inputStyle} />
            </div>
          </Row>
          <div>
            <label style={labelStyle}>Season</label>
            <select value={form.season ?? ""} onChange={(e) => set("season", e.target.value || null)} style={inputStyle}>
              <option value="">Not specified</option>
              {SEASONS.map((x) => <option key={x.value} value={x.value}>{x.en} — {x.ar}</option>)}
            </select>
          </div>
          <Row>
            <Field label="Care (e.g. Dry clean only)" value={form.careEn} onChange={(v) => set("careEn", v)} />
            <Field label="العناية" value={form.careAr} onChange={(v) => set("careAr", v)} dir="rtl" />
          </Row>
        </Section>

        {/* Photos */}
        <Section label="Photos (first = draped/card, second = mannequin/hover)">
          <div style={{ display: "flex", gap: "0.75rem", flexWrap: "wrap", marginBottom: "0.75rem" }}>
            {form.photos.map((ph, i) => (
              <div key={i} style={{ position: "relative", width: 90, height: 112 }}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={ph.src} alt={ph.alt} style={{ width: "100%", height: "100%", objectFit: "cover", borderRadius: "var(--radius-sm)", border: "1px solid var(--border)" }} />
                <button
                  type="button"
                  onClick={() => removePhoto(i)}
                  style={{
                    position: "absolute", top: -6, right: -6,
                    background: "var(--color-error-solid)", border: "none", color: "var(--paper)",
                    borderRadius: "50%", width: 20, height: 20,
                    cursor: "pointer", fontSize: "0.7rem",
                    display: "flex", alignItems: "center", justifyContent: "center",
                  }}
                >✕</button>
                <p style={{ fontSize: "0.65rem", color: "var(--fg-muted)", textAlign: "center" }}>
                  {i === 0 ? "Draped" : i === 1 ? "Mannequin" : `Photo ${i+1}`}
                </p>
              </div>
            ))}
          </div>
          <div style={{ display: "flex", gap: "0.75rem", alignItems: "center" }}>
            <input ref={fileRef} type="file" accept="image/*" style={{ color: "var(--fg-muted)", fontSize: "0.82rem" }} />
            <button type="button" onClick={uploadPhoto} disabled={uploadingIdx !== null} style={goldBtnSmall}>
              {uploadingIdx !== null ? "Uploading…" : "Upload Photo"}
            </button>
          </div>
        </Section>

        {error && <p style={{ color: "var(--color-error)" }}>{error}</p>}

        <div style={{ display: "flex", gap: "1rem", justifyContent: "flex-end" }}>
          <button type="button" onClick={onCancel} style={outlineBtn}>{t(locale, "adminCancel")}</button>
          <button type="submit" disabled={saving} style={goldBtn}>
            {saving ? t(locale, "loading") : t(locale, "adminSave")}
          </button>
        </div>
      </form>
    </div>
  );
}

function Section({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div style={{
      backgroundColor: "var(--bg-card)",
      border: "1px solid var(--border)",
      borderRadius: "var(--radius-md)",
      padding: "1.25rem",
    }}>
      <h3 style={{ color: "var(--fg-muted)", fontSize: "0.75rem", textTransform: "uppercase", letterSpacing: "0.08em", marginBottom: "1rem" }}>{label}</h3>
      <div style={{ display: "flex", flexDirection: "column", gap: "0.75rem" }}>{children}</div>
    </div>
  );
}

function Info({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <span style={labelStyle}>{label}</span>
      <span style={{ color: "var(--fg-body)", fontSize: "0.9rem" }}>{value}</span>
    </div>
  );
}

function Row({ children }: { children: React.ReactNode }) {
  return <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0.75rem" }}>{children}</div>;
}

function Field({ label, value, onChange, multiline, dir }: {
  label: string; value: string; onChange: (v: string) => void;
  multiline?: boolean; dir?: string;
}) {
  const style: React.CSSProperties = { ...inputStyle, direction: dir as "rtl" | "ltr" | undefined };
  return (
    <div>
      <label style={labelStyle}>{label}</label>
      {multiline
        ? <textarea value={value} onChange={(e) => onChange(e.target.value)} style={{ ...style, minHeight: 72, resize: "vertical" }} />
        : <input type="text" value={value} onChange={(e) => onChange(e.target.value)} style={style} />}
    </div>
  );
}

const labelStyle: React.CSSProperties = {
  display: "block",
  color: "var(--fg-muted)",
  fontSize: "0.75rem",
  textTransform: "uppercase",
  letterSpacing: "0.07em",
  marginBottom: "0.25rem",
};

const inputStyle: React.CSSProperties = {
  width: "100%",
  background: "var(--bg)",
  border: "1px solid var(--border)",
  color: "var(--fg-body)",
  borderRadius: "var(--radius-sm)",
  padding: "0.5rem 0.7rem",
  fontSize: "0.88rem",
};

const goldBtn: React.CSSProperties = {
  background: "var(--action-bg)",
  color: "var(--action-fg)",
  border: "none",
  borderRadius: "var(--radius-sm)",
  padding: "0.7rem 1.5rem",
  cursor: "pointer",
  fontWeight: 700,
  fontSize: "0.9rem",
  whiteSpace: "nowrap",
};

const goldBtnSmall: React.CSSProperties = { ...goldBtn, padding: "0.4rem 0.9rem", fontSize: "0.8rem" };

const outlineBtn: React.CSSProperties = {
  background: "none",
  border: "1px solid var(--border)",
  color: "var(--fg-muted)",
  borderRadius: "var(--radius-sm)",
  padding: "0.5rem 1rem",
  cursor: "pointer",
  fontSize: "0.85rem",
  whiteSpace: "nowrap",
};
