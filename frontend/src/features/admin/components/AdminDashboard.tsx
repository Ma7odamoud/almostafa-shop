// Admin dashboard client component
"use client";
import React, { useEffect, useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import { useLang } from "@/lib/preferences/preferences";
import { t } from "@/lib/i18n";
import { formatPrice } from "@/lib/format";
import { adminService, type AdminFabric, type Order } from "@/features/admin/services/admin";
import { authService } from "@/features/auth/services/auth";
import { ApiError, errorMessage } from "@/lib/api/errors";
import FabricForm from "./FabricForm";
import BackInStockPanel from "./BackInStockPanel";

type Tab = "fabrics" | "orders" | "waiting";

const FABRICS_PAGE_SIZE = 100;

const PAYMENT_LABELS: Record<string, string> = {
  cod: "Cash on delivery",
  wallet: "Mobile wallet",
  card: "Visa / card",
  "bank-transfer": "Bank transfer",
};
const ORDERS_PAGE_SIZE = 50;

export default function AdminDashboard({ email }: { email: string }) {
  const { locale } = useLang();
  const router = useRouter();
  const [tab, setTab] = useState<Tab>("fabrics");
  const [fabrics, setFabrics] = useState<AdminFabric[]>([]);
  const [fabricPage, setFabricPage] = useState({ page: 1, totalPages: 1 });
  const [orders, setOrders] = useState<Order[]>([]);
  const [orderPage, setOrderPage] = useState({ page: 1, totalPages: 1 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [editingFabric, setEditingFabric] = useState<AdminFabric | null>(null);
  const [openOrder, setOpenOrder] = useState<string | null>(null);

  const handleError = useCallback((err: unknown) => {
    if (err instanceof ApiError && err.isUnauthorized) {
      router.push("/admin/login");
      return;
    }
    setError(errorMessage(err, locale));
  }, [router, locale]);

  const loadFabrics = useCallback(async (page = 1) => {
    setLoading(true);
    try {
      const result = await adminService.listFabrics(page, FABRICS_PAGE_SIZE);
      setFabrics(result.items);
      setFabricPage({ page: result.page, totalPages: result.totalPages });
    } catch (err) {
      handleError(err);
    } finally {
      setLoading(false);
    }
  }, [handleError]);

  const loadOrders = useCallback(async (page = 1) => {
    try {
      const result = await adminService.listOrders(page, ORDERS_PAGE_SIZE);
      setOrders(result.items);
      setOrderPage({ page: result.page, totalPages: result.totalPages });
    } catch (err) {
      handleError(err);
    }
  }, [handleError]);

  useEffect(() => {
    // Initial data load for the dashboard.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    loadFabrics();
    loadOrders();
  }, [loadFabrics, loadOrders]);

  async function logout() {
    await authService.logout().catch(() => {});
    router.push("/admin/login");
    router.refresh();
  }

  async function deleteFabric(id: string) {
    if (!confirm(locale === "ar" ? "حذف هذا القماش؟" : "Delete this fabric?")) return;
    setError("");
    try {
      await adminService.deleteFabric(id);
      await loadFabrics(fabricPage.page);
    } catch (err) {
      handleError(err);
    }
  }

  if (editingFabric) {
    return (
      <FabricForm
        fabric={editingFabric}
        onCancel={() => { setEditingFabric(null); loadFabrics(fabricPage.page); }}
        onSaved={() => { setEditingFabric(null); loadFabrics(fabricPage.page); }}
      />
    );
  }

  return (
    <div style={{ maxWidth: 1100, margin: "0 auto", padding: "2rem 1.5rem" }}>
      {/* Admin header */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "1rem" }}>
        <div>
          <div className="admin-badge" style={{ marginBottom: "0.5rem" }}>🔒 Admin — Not public</div>
          <h1 style={{ color: "var(--fg)", fontSize: "1.6rem", fontWeight: 400 }}>
            {t(locale, "adminTitle")}
          </h1>
          <p style={{ color: "var(--fg-muted)", fontSize: "0.82rem" }}>{email}</p>
        </div>
        <button onClick={logout} style={outlineBtn}>{t(locale, "adminLogout")}</button>
      </div>

      {/* Tabs */}
      <div style={{ display: "flex", gap: "0.5rem", marginBottom: "2rem", borderBottom: "1px solid var(--border)", paddingBottom: "0.5rem" }}>
        {(["fabrics", "orders", "waiting"] as Tab[]).map((t_) => (
          <button
            key={t_}
            onClick={() => setTab(t_)}
            style={{
              background: "none",
              border: "none",
              color: tab === t_ ? "var(--fg)" : "var(--fg-muted)",
              cursor: "pointer",
              fontSize: "0.9rem",
              whiteSpace: "nowrap",
              padding: "0.4rem 0.8rem",
              borderBottom: tab === t_ ? "2px solid var(--fg)" : "2px solid transparent",
              transition: "color 0.25s",
            }}
          >
            {t_ === "fabrics" ? t(locale, "adminProducts") : t_ === "orders" ? t(locale, "adminOrders") : t(locale, "adminWaiting")}
          </button>
        ))}
      </div>

      {error && (
        <p role="alert" style={{ color: "var(--color-error)", fontSize: "0.85rem", marginBottom: "1rem" }}>{error}</p>
      )}

      {/* Fabrics tab */}
      {tab === "fabrics" && (
        <>
          <p style={{ color: "var(--fg-muted)", fontSize: "0.82rem", marginBottom: "1rem" }}>
            Fabrics come from the shop system: turn on &quot;Show on website&quot; there and the fabric appears here within a minute.
            Here you only add photos, descriptions and details.
          </p>
          {loading ? (
            <p style={{ color: "var(--fg-muted)" }}>{t(locale, "loading")}</p>
          ) : (
            <div style={{ overflowX: "auto" }}>
              <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "0.88rem" }}>
                <thead>
                  <tr style={{ borderBottom: "1px solid var(--border)" }}>
                    {["Name", "Shop fabric", "Price/m", "Available", "On website", "Waiting", "Actions"].map((h) => (
                      <th key={h} style={th}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {fabrics.map((f) => (
                    <tr key={f.id} style={{ borderBottom: "1px solid var(--border)", opacity: f.listed ? 1 : 0.55 }}>
                      <td style={td}>
                        {f.nameEn || f.nameAr}
                        {f.photos.length === 0 && <span style={{ color: "var(--color-warning)", fontSize: "0.72rem", display: "block" }}>No photos yet</span>}
                      </td>
                      <td style={td}>{f.system ? `${f.system.name} (${f.system.sku})` : <span style={{ color: "var(--color-warning)" }}>Not linked</span>}</td>
                      <td style={{ ...td, color: f.system && f.system.pricePerMeter > 0 ? "var(--fg-body)" : "var(--color-warning)" }}>
                        {f.system && f.system.pricePerMeter > 0 ? f.system.pricePerMeter : "Upon inquiry"}
                      </td>
                      <td style={{ ...td, color: f.system && f.system.availableMeters > 0 ? "var(--fg-body)" : "var(--color-error)" }}>
                        {f.system ? (f.system.availableMeters > 0 ? `${f.system.availableMeters}m` : "Sold out") : "—"}
                      </td>
                      <td style={td}>{f.listed ? "👁 Yes" : "🙈 No"}</td>
                      <td style={td}>{f.waitingForStock > 0 ? f.waitingForStock : "—"}</td>
                      <td style={{ ...td, display: "flex", gap: "0.4rem", flexWrap: "wrap" }}>
                        <button onClick={() => setEditingFabric(f)} style={smallBtn}>{t(locale, "adminEdit")}</button>
                        <button onClick={() => deleteFabric(f.id)} style={{ ...smallBtn, color: "var(--color-error)", borderColor: "var(--color-error)" }}>
                          {t(locale, "adminDelete")}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <Pager {...fabricPage} onPage={loadFabrics} />
            </div>
          )}
        </>
      )}

      {tab === "waiting" && <BackInStockPanel onError={handleError} />}

      {/* Orders tab */}
      {tab === "orders" && (
        <div>
          {orders.length === 0 ? (
            <p style={{ color: "var(--fg-muted)" }}>{t(locale, "adminNoOrders")}</p>
          ) : (
            <div style={{ overflowX: "auto" }}>
            <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "0.85rem" }}>
              <thead>
                <tr style={{ borderBottom: "1px solid var(--border)" }}>
                  {["Order", "Customer", "Phone", "Area", "Total", "Payment", "Date", ""].map((h) => (
                    <th key={h} style={th}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {orders.map((o) => {
                  const open = openOrder === o.id;
                  return (
                    <React.Fragment key={o.id}>
                      <tr style={{ borderBottom: open ? "none" : "1px solid var(--border)" }}>
                        <td style={{ ...td, direction: "ltr", whiteSpace: "nowrap" }}>{o.id}</td>
                        <td style={td}>{o.name}</td>
                        <td style={{ ...td, direction: "ltr", whiteSpace: "nowrap" }}>
                          {o.phone ? <a href={`tel:${o.phone}`} style={{ color: "var(--fg-body)" }}>{o.phone}</a> : "—"}
                        </td>
                        <td style={td}>{[o.area, o.governorateLabel?.en].filter(Boolean).join(", ") || "—"}</td>
                        <td style={{ ...td, whiteSpace: "nowrap" }}>{o.total > 0 ? formatPrice(o.total, "en") : "—"}</td>
                        <td style={td}>{PAYMENT_LABELS[o.paymentMethod] ?? o.paymentMethod}</td>
                        <td style={{ ...td, whiteSpace: "nowrap" }}>{new Date(o.createdAt).toLocaleDateString()}</td>
                        <td style={td}>
                          <button onClick={() => setOpenOrder(open ? null : o.id)} style={smallBtn} aria-expanded={open}>
                            {open ? "Hide" : "Details"}
                          </button>
                        </td>
                      </tr>
                      {open && (
                        <tr style={{ borderBottom: "1px solid var(--border)" }}>
                          <td colSpan={8} style={{ ...td, paddingTop: 0 }}>
                            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))", gap: "1rem 2rem", background: "var(--bg-card)", border: "1px solid var(--border)", borderRadius: "var(--radius-sm)", padding: "1rem" }}>
                              <div>
                                <p style={detailLabel}>Delivery address</p>
                                <p style={{ whiteSpace: "pre-wrap" }}>{o.address || "—"}</p>
                                <p style={{ color: "var(--fg-muted)", marginTop: "0.25rem" }}>{[o.area, o.governorateLabel?.en].filter(Boolean).join(", ")}</p>
                                {o.email && <p style={{ marginTop: "0.5rem", direction: "ltr" }}>{o.email}</p>}
                                <p style={{ ...detailLabel, marginTop: "0.75rem" }}>Status</p>
                                <p style={{ color: "var(--color-warning)" }}>{o.status}</p>
                              </div>
                              <div>
                                <p style={detailLabel}>Fabrics</p>
                                {o.items.map((i) => (
                                  <div key={i.fabricId} style={{ display: "flex", justifyContent: "space-between", gap: "1rem", padding: "0.3rem 0", borderBottom: "1px solid var(--border)" }}>
                                    <span>{i.fabricNameEn || i.fabricNameAr} <span style={{ color: "var(--fg-muted)" }}>· {i.meters} m</span></span>
                                    <span style={{ whiteSpace: "nowrap" }}>{i.lineTotal > 0 ? formatPrice(i.lineTotal, "en") : "On inquiry"}</span>
                                  </div>
                                ))}
                              </div>
                            </div>
                          </td>
                        </tr>
                      )}
                    </React.Fragment>
                  );
                })}
              </tbody>
            </table>
            </div>
          )}
          <Pager {...orderPage} onPage={loadOrders} />
        </div>
      )}
    </div>
  );
}

/** Only rendered when there is more than one page. */
function Pager({ page, totalPages, onPage }: { page: number; totalPages: number; onPage: (page: number) => void }) {
  if (totalPages <= 1) return null;
  return (
    <div style={{ display: "flex", gap: "0.5rem", justifyContent: "center", alignItems: "center", marginTop: "1rem" }}>
      <button style={smallBtn} disabled={page <= 1} onClick={() => onPage(page - 1)}>‹</button>
      <span style={{ color: "var(--fg-muted)", fontSize: "0.8rem" }}>{page} / {totalPages}</span>
      <button style={smallBtn} disabled={page >= totalPages} onClick={() => onPage(page + 1)}>›</button>
    </div>
  );
}

const detailLabel: React.CSSProperties = {
  color: "var(--fg-muted)",
  fontSize: "0.7rem",
  textTransform: "uppercase",
  letterSpacing: "0.07em",
  marginBottom: "0.3rem",
};

const th: React.CSSProperties = {
  textAlign: "start",
  color: "var(--fg-muted)",
  fontSize: "0.75rem",
  textTransform: "uppercase",
  letterSpacing: "0.07em",
  padding: "0.5rem 0.75rem",
};

const td: React.CSSProperties = {
  color: "var(--fg-body)",
  padding: "0.6rem 0.75rem",
  verticalAlign: "middle",
};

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

const smallBtn: React.CSSProperties = {
  background: "none",
  border: "1px solid var(--border)",
  color: "var(--fg-muted)",
  borderRadius: "var(--radius-sm)",
  padding: "0.25rem 0.6rem",
  cursor: "pointer",
  fontSize: "0.75rem",
  whiteSpace: "nowrap",
};
