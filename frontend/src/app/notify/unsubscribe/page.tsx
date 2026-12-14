// Stop a back-in-stock notification. Linked from the message the customer received.
// The customer confirms with a button (a POST), so link previews in mail apps never cancel it by accident.
"use client";
import React, { Suspense, useState } from "react";
import { useSearchParams } from "next/navigation";
import { useLang } from "@/lib/preferences/preferences";
import { t } from "@/lib/i18n";
import { catalogService } from "@/features/catalog/services/catalog";
import { ApiError, errorMessage } from "@/lib/api/errors";

function UnsubscribeContent() {
  const { locale } = useLang();
  const token = useSearchParams().get("token") ?? "";
  const [state, setState] = useState<"ask" | "busy" | "done" | "invalid" | "error">(token ? "ask" : "invalid");
  const [fabricName, setFabricName] = useState("");
  const [error, setError] = useState("");

  async function confirm() {
    setState("busy");
    try {
      const result = await catalogService.unsubscribe(token);
      setFabricName(locale === "ar" ? result.fabricNameAr || result.fabricNameEn : result.fabricNameEn || result.fabricNameAr);
      setState("done");
    } catch (err) {
      if (err instanceof ApiError && (err.status === 404 || err.status === 400)) setState("invalid");
      else {
        setError(errorMessage(err, locale));
        setState("error");
      }
    }
  }

  return (
    <div style={{ maxWidth: 520, margin: "0 auto", padding: "4rem 1.5rem", textAlign: "center" }}>
      <h1 style={{ color: "var(--fg)", fontSize: "1.5rem", fontWeight: 400, marginBottom: "1rem" }}>{t(locale, "unsubscribeTitle")}</h1>
      {state === "invalid" && <p style={{ color: "var(--fg-muted)" }}>{t(locale, "unsubscribeInvalid")}</p>}
      {state === "done" && (
        <p role="status" style={{ color: "var(--fg-body)" }}>
          {t(locale, "unsubscribeDone")}{fabricName && ` (${fabricName})`}
        </p>
      )}
      {(state === "ask" || state === "busy" || state === "error") && (
        <>
          <p style={{ color: "var(--fg-body)", marginBottom: "1.5rem" }}>{t(locale, "unsubscribeConfirm")}</p>
          {error && <p role="alert" style={{ color: "#e55", marginBottom: "1rem" }}>{error}</p>}
          <button
            onClick={confirm}
            disabled={state === "busy"}
            style={{ background: "var(--btn-bg)", color: "var(--btn-fg)", border: "none", borderRadius: "var(--radius-sm)", padding: "0.8rem 1.6rem", fontWeight: 600, cursor: "pointer" }}
          >
            {state === "busy" ? t(locale, "loading") : t(locale, "unsubscribeButton")}
          </button>
        </>
      )}
    </div>
  );
}

export default function UnsubscribePage() {
  return (
    <Suspense>
      <UnsubscribeContent />
    </Suspense>
  );
}
