"use client";
import React, { useEffect, useState, useCallback, useMemo, useRef } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import { useLang, useTheme } from "@/lib/preferences/preferences";
import { formatPrice } from "@/lib/format";
import { adminService, type AdminFabric, type Order } from "@/features/admin/services/admin";
import { authService } from "@/features/auth/services/auth";
import { ApiError, errorMessage } from "@/lib/api/errors";
import { COLOR_SWATCHES } from "@/features/catalog/components/FilterSidebar";
import {
  BellIcon,
  CubeIcon,
  CurrencyIcon,
  GearIcon,
  HomeIcon,
  ListIcon,
  MagnifyingGlassIcon,
  MoonIcon,
  ReceiptIcon,
  SlidersIcon,
  StarIcon,
  SunIcon,
  TagIcon,
  UsersIcon,
  XIcon,
} from "@/components/ui/Icons";
import FabricForm from "./FabricForm";
import BackInStockPanel from "./BackInStockPanel";
import FeaturedFabricsPanel from "./FeaturedFabricsPanel";
import OrderDetailDrawer, {
  ORDER_STATUS_OPTIONS,
  paymentLabel,
  statusMeta,
} from "./OrderDetailDrawer";
import {
  CategoriesView,
  CustomersView,
  OffersView,
  SettingsView,
} from "./AdminSecondaryViews";

type Tab =
  | "overview"
  | "fabrics"
  | "featured"
  | "categories"
  | "orders"
  | "waiting"
  | "customers"
  | "offers"
  | "settings";

const FABRICS_PAGE_SIZE = 100;
const ORDERS_PAGE_SIZE = 50;

function exportOrdersCsv(orders: Order[]) {
  const esc = (v: string) => `"${v.replace(/"/g, '""')}"`;
  const headers = ["OrderId", "Customer", "Phone", "Governorate", "Area", "Total", "Payment", "Status", "CreatedAt"];
  const rows = orders.map((o) => [
    o.id,
    o.name,
    o.phone,
    o.governorate,
    o.area,
    String(o.total),
    o.paymentMethod,
    o.status,
    o.createdAt,
  ]);
  const csv = [headers.map(esc).join(","), ...rows.map((r) => r.map(esc).join(","))].join("\n");
  const blob = new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "almostafa-orders.csv";
  a.click();
  URL.revokeObjectURL(url);
}

export default function AdminDashboard({ email, initialTab = "overview" }: { email: string; initialTab?: Tab }) {
  const { locale, toggleLocale } = useLang();
  const { theme, toggleTheme } = useTheme();
  const router = useRouter();
  const isAr = locale === "ar";
  const logoSrc = theme === "light" ? "/logo-light.png" : "/logo-dark.png";

  const [tab, setTab] = useState<Tab>(initialTab);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [fabrics, setFabrics] = useState<AdminFabric[]>([]);
  const [fabricPage, setFabricPage] = useState({ page: 1, totalPages: 1 });
  const [orders, setOrders] = useState<Order[]>([]);
  const [orderPage, setOrderPage] = useState({ page: 1, totalPages: 1 });
  const [waitingTotal, setWaitingTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [editingFabric, setEditingFabric] = useState<AdminFabric | null>(null);
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);

  // Filters & Search
  const [globalSearch, setGlobalSearch] = useState("");
  const [fabricSearch, setFabricSearch] = useState("");
  const [fabricFilter, setFabricFilter] = useState<string>("all");
  const [orderSearch, setOrderSearch] = useState("");
  const [orderStatusFilter, setOrderStatusFilter] = useState<string>("all");
  const [orderQuickFilter, setOrderQuickFilter] = useState<string>("all");
  const [chartRange, setChartRange] = useState<"7d" | "30d">("7d");
  const searchInputRef = useRef<HTMLInputElement>(null);

  const handleError = useCallback(
    (err: unknown) => {
      if (err instanceof ApiError && err.isUnauthorized) {
        router.push("/admin/login");
        return;
      }
      setError(errorMessage(err, locale));
    },
    [router, locale],
  );

  const loadFabrics = useCallback(
    async (page = 1) => {
      setLoading(true);
      try {
        const result = await adminService.listFabrics(page, FABRICS_PAGE_SIZE);
        setFabrics(result.items);
        setFabricPage({ page: result.page, totalPages: result.totalPages });
        setWaitingTotal(result.items.reduce((sum, f) => sum + f.waitingForStock, 0));
      } catch (err) {
        handleError(err);
      } finally {
        setLoading(false);
      }
    },
    [handleError],
  );

  const loadOrders = useCallback(
    async (page = 1) => {
      try {
        const result = await adminService.listOrders(page, ORDERS_PAGE_SIZE);
        setOrders(result.items);
        setOrderPage({ page: result.page, totalPages: result.totalPages });
      } catch (err) {
        handleError(err);
      }
    },
    [handleError],
  );

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    loadFabrics();
    loadOrders();
  }, [loadFabrics, loadOrders]);

  // Ctrl+K / Cmd+K shortcut for global search
  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        searchInputRef.current?.focus();
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  async function logout() {
    await authService.logout().catch(() => {});
    router.push("/admin/login");
    router.refresh();
  }

  async function deleteFabric(id: string) {
    if (!confirm(isAr ? "حذف هذا القماش؟" : "Delete this fabric?")) return;
    setError("");
    try {
      await adminService.deleteFabric(id);
      await loadFabrics(fabricPage.page);
    } catch (err) {
      handleError(err);
    }
  }

  function handleGlobalSearchSubmit(e: React.FormEvent) {
    e.preventDefault();
    const q = globalSearch.trim();
    if (!q) return;
    if (q.toLowerCase().startsWith("order") || q.startsWith("#") || /^\d{4,}$/.test(q)) {
      setOrderSearch(q);
      setTab("orders");
    } else {
      setFabricSearch(q);
      setTab("fabrics");
    }
    setEditingFabric(null);
  }

  // Derived metrics
  const pendingOrdersCount = useMemo(
    () => orders.filter((o) => o.status === "pending").length,
    [orders],
  );

  const listedFabricsCount = useMemo(() => fabrics.filter((f) => f.listed).length, [fabrics]);
  const lowStockFabrics = useMemo(
    () => fabrics.filter((f) => f.system && f.system.availableMeters > 0 && f.system.availableMeters < 10),
    [fabrics],
  );
  const soldOutWithWaiting = useMemo(
    () => fabrics.filter((f) => f.system && f.system.availableMeters <= 0 && f.waitingForStock > 0),
    [fabrics],
  );
  const missingPhotosFabrics = useMemo(
    () => fabrics.filter((f) => f.photos.length === 0 && !f.primaryPhoto),
    [fabrics],
  );
  const unlinkedFabrics = useMemo(() => fabrics.filter((f) => !f.system), [fabrics]);

  const monthSales = useMemo(() => {
    const now = new Date();
    return orders
      .filter((o) => {
        const d = new Date(o.createdAt);
        return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear() && o.status !== "cancelled";
      })
      .reduce((sum, o) => sum + o.total, 0);
  }, [orders]);

  // 7-day sales chart data
  const chartData = useMemo(() => {
    const days = 7;
    const result: { label: string; shortLabel: string; total: number; count: number }[] = [];
    const now = new Date();
    for (let i = days - 1; i >= 0; i--) {
      const d = new Date(now);
      d.setDate(now.getDate() - i);
      const dayTotal = orders
        .filter((o) => {
          const od = new Date(o.createdAt);
          return (
            od.getDate() === d.getDate() &&
            od.getMonth() === d.getMonth() &&
            od.getFullYear() === d.getFullYear() &&
            o.status !== "cancelled"
          );
        })
        .reduce((s, o) => s + o.total, 0);
      const dayCount = orders.filter((o) => {
        const od = new Date(o.createdAt);
        return (
          od.getDate() === d.getDate() &&
          od.getMonth() === d.getMonth() &&
          od.getFullYear() === d.getFullYear()
        );
      }).length;
      result.push({
        label: d.toLocaleDateString(isAr ? "ar-EG" : "en-US", { weekday: "short" }),
        shortLabel: d.toLocaleDateString(isAr ? "ar-EG" : "en-US", { weekday: "narrow" }),
        total: dayTotal,
        count: dayCount,
      });
    }
    return result;
  }, [orders, isAr]);

  const maxChartVal = Math.max(1, ...chartData.map((d) => d.total));
  const weekTotal = chartData.reduce((s, d) => s + d.total, 0);
  const weekOrdersCount = chartData.reduce((s, d) => s + d.count, 0);

  // Inventory alerts
  const alerts = useMemo(() => {
    const list: {
      id: string;
      title: string;
      subtitle: string;
      tone: "warning" | "error" | "info";
      actionLabel: string;
      onAction: () => void;
    }[] = [];

    if (lowStockFabrics[0]) {
      const f = lowStockFabrics[0];
      list.push({
        id: `low-${f.id}`,
        title: isAr ? f.nameAr || f.nameEn : f.nameEn || f.nameAr,
        subtitle: isAr
          ? `متبقي ${f.system?.availableMeters} متر فقط — مخزون منخفض`
          : `Only ${f.system?.availableMeters} m left — low stock`,
        tone: "warning",
        actionLabel: isAr ? "تحديث" : "Edit",
        onAction: () => setEditingFabric(f),
      });
    }
    if (soldOutWithWaiting[0]) {
      const f = soldOutWithWaiting[0];
      list.push({
        id: `wait-${f.id}`,
        title: isAr ? f.nameAr || f.nameEn : f.nameEn || f.nameAr,
        subtitle: isAr
          ? `نفد المخزون • ${f.waitingForStock} عملاء بالانتظار`
          : `Sold out • ${f.waitingForStock} customers waiting`,
        tone: "error",
        actionLabel: isAr ? "واتساب" : "WhatsApp",
        onAction: () => setTab("waiting"),
      });
    }
    if (missingPhotosFabrics[0]) {
      const f = missingPhotosFabrics[0];
      list.push({
        id: `photo-${f.id}`,
        title: isAr ? f.nameAr || f.nameEn : f.nameEn || f.nameAr,
        subtitle: isAr ? "لا توجد صور مرفوعة للموقع بعد" : "No website photos uploaded yet",
        tone: "warning",
        actionLabel: isAr ? "رفع صور" : "Upload",
        onAction: () => setEditingFabric(f),
      });
    }
    if (unlinkedFabrics[0]) {
      const f = unlinkedFabrics[0];
      list.push({
        id: `link-${f.id}`,
        title: isAr ? f.nameAr || f.nameEn : f.nameEn || f.nameAr,
        subtitle: isAr ? "غير مرتبط بقماش في نظام المحل" : "Not linked to a shop system fabric",
        tone: "info",
        actionLabel: isAr ? "ربط الآن" : "Link now",
        onAction: () => setEditingFabric(f),
      });
    }
    return list;
  }, [lowStockFabrics, soldOutWithWaiting, missingPhotosFabrics, unlinkedFabrics, isAr]);

  // Distinct categories for fabrics filter
  const fabricCategories = useMemo(() => {
    const set = new Set<string>();
    for (const f of fabrics) {
      if (f.system?.typeName) set.add(f.system.typeName);
    }
    return [...set];
  }, [fabrics]);

  const filteredFabrics = useMemo(() => {
    const q = fabricSearch.trim().toLowerCase();
    return fabrics.filter((f) => {
      if (fabricFilter === "low" && !(f.system && f.system.availableMeters > 0 && f.system.availableMeters < 10)) {
        return false;
      }
      if (fabricFilter !== "all" && fabricFilter !== "low" && f.system?.typeName !== fabricFilter) {
        return false;
      }
      if (!q) return true;
      return (
        f.nameAr.toLowerCase().includes(q) ||
        f.nameEn.toLowerCase().includes(q) ||
        (f.system?.sku.toLowerCase().includes(q) ?? false) ||
        (f.system?.name.toLowerCase().includes(q) ?? false)
      );
    });
  }, [fabrics, fabricSearch, fabricFilter]);

  const filteredOrders = useMemo(() => {
    const q = orderSearch.trim().toLowerCase();
    return orders.filter((o) => {
      if (orderStatusFilter !== "all" && o.status !== orderStatusFilter) return false;
      if (orderQuickFilter === "cod" && o.paymentMethod !== "cod") return false;
      if (orderQuickFilter === "wallet" && o.paymentMethod !== "wallet") return false;
      if (orderQuickFilter === "cairo" && o.governorate !== "cairo") return false;
      if (orderQuickFilter === "giza" && o.governorate !== "giza") return false;
      if (!q) return true;
      return (
        o.id.toLowerCase().includes(q) ||
        o.name.toLowerCase().includes(q) ||
        o.phone.toLowerCase().includes(q) ||
        o.area.toLowerCase().includes(q)
      );
    });
  }, [orders, orderSearch, orderStatusFilter, orderQuickFilter]);

  const navItems: { id: Tab; labelAr: string; labelEn: string; icon: React.ReactNode; badge?: number }[] = [
    { id: "overview", labelAr: "نظرة عامة", labelEn: "Overview", icon: <HomeIcon size={18} /> },
    { id: "fabrics", labelAr: "الأقمشة والمخزون", labelEn: "Fabrics & Inventory", icon: <CubeIcon size={18} /> },
    { id: "featured", labelAr: "أفضل أقمشة الشهر", labelEn: "Monthly Featured", icon: <StarIcon size={18} /> },
    { id: "categories", labelAr: "التصنيفات والخصائص", labelEn: "Categories & Attributes", icon: <SlidersIcon size={18} /> },
    { id: "orders", labelAr: "الطلبات", labelEn: "Orders", icon: <ReceiptIcon size={18} />, badge: pendingOrdersCount || undefined },
    { id: "waiting", labelAr: "طلبات التنبيه", labelEn: "Back-in-Stock", icon: <BellIcon size={18} />, badge: waitingTotal || undefined },
    { id: "customers", labelAr: "العملاء", labelEn: "Customers", icon: <UsersIcon size={18} /> },
    { id: "offers", labelAr: "العروض والخصومات", labelEn: "Offers & Discounts", icon: <TagIcon size={18} /> },
    { id: "settings", labelAr: "إعدادات المتجر", labelEn: "Store Settings", icon: <GearIcon size={18} /> },
  ];

  const adminInitial = (email.trim()[0] || "A").toUpperCase();

  function selectTab(next: Tab) {
    setEditingFabric(null);
    setTab(next);
    setMobileMenuOpen(false);
  }

  function renderSidebarNav() {
    return (
      <>
        <div className="adm-sidebar__brand">
          <Image
            src={logoSrc}
            alt="Al-Mostafa"
            unoptimized
            width={44}
            height={44}
            style={{ objectFit: "contain", height: 42, width: "auto" }}
          />
          <div>
            <div style={{ fontSize: 15, fontWeight: 700, color: "var(--fg)", lineHeight: 1.2 }}>
              {isAr ? "أقمشة المصطفى" : "Al-Mostafa"}
            </div>
            <div style={{ fontSize: 10.5, letterSpacing: "0.08em", color: "var(--fg-muted)", marginTop: 2 }}>
              AL-MOSTAFA ADMIN
            </div>
          </div>
        </div>

        <nav className="adm-nav" aria-label={isAr ? "قائمة لوحة الإدارة" : "Admin navigation"}>
          {navItems.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => selectTab(item.id)}
              className="adm-nav__item"
              aria-current={tab === item.id && !editingFabric ? "page" : undefined}
            >
              <span className="adm-nav__item-label">
                {item.icon}
                <span>{isAr ? item.labelAr : item.labelEn}</span>
              </span>
              {item.badge !== undefined && item.badge > 0 && (
                <span className="adm-nav__badge">{item.badge}</span>
              )}
            </button>
          ))}
        </nav>

        <div className="adm-sync-card">
          <div style={{ display: "flex", alignItems: "center", gap: 6, color: "var(--color-success)", fontWeight: 700 }}>
            <span style={{ width: 7, height: 7, borderRadius: "50%", background: "var(--color-success)" }} />
            <span>{isAr ? "متصل بنظام المحل" : "Synced with Shop System"}</span>
          </div>
          <div style={{ color: "var(--fg-muted)", marginTop: 4 }}>
            {isAr ? "وسط البلد، القاهرة • المزامنة مفعّلة" : "Downtown Cairo • Live sync active"}
          </div>
        </div>

        <button type="button" onClick={logout} className="adm-pill-btn" style={{ width: "100%" }}>
          {isAr ? "تسجيل الخروج" : "Sign Out"}
        </button>
      </>
    );
  }

  return (
    <div className="adm-shell">
      {/* Desktop Right-Side (RTL Start) Sidebar */}
      <aside className="adm-sidebar">{renderSidebarNav()}</aside>

      {/* Mobile Navigation Drawer */}
      {mobileMenuOpen && (
        <div className="adm-drawer-backdrop" onClick={() => setMobileMenuOpen(false)}>
          <div
            className="adm-drawer-panel"
            style={{ width: "min(300px, 86vw)", padding: 18, gap: 16 }}
            onClick={(e) => e.stopPropagation()}
          >
            <div style={{ display: "flex", justifyContent: "flex-end" }}>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                className="adm-icon-circle"
                aria-label={isAr ? "إغلاق القائمة" : "Close menu"}
              >
                <XIcon size={17} />
              </button>
            </div>
            {renderSidebarNav()}
          </div>
        </div>
      )}

      {/* Main Content Area */}
      <div className="adm-main">
        {/* Top Header Bar */}
        <header className="adm-topbar">
          <div className="adm-topbar__mobile-left">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="adm-icon-circle"
              aria-label={isAr ? "فتح القائمة" : "Open menu"}
            >
              <ListIcon size={19} />
            </button>
          </div>

          <div className="adm-topbar__mobile-logo">
            <Image
              src={logoSrc}
              alt="Al-Mostafa"
              unoptimized
              width={92}
              height={40}
              style={{ objectFit: "contain", height: 34, width: "auto" }}
            />
          </div>

          <form onSubmit={handleGlobalSearchSubmit} className="adm-topbar__desktop-search">
            <div className="adm-search-box">
              <span className="adm-search-box__icon">
                <MagnifyingGlassIcon size={16} />
              </span>
              <input
                ref={searchInputRef}
                type="search"
                value={globalSearch}
                onChange={(e) => setGlobalSearch(e.target.value)}
                placeholder={isAr ? "ابحث عن قماش، رقم طلب، أو عميل..." : "Search fabric, order ID, or customer..."}
              />
              <span className="adm-search-box__kbd">Ctrl+K</span>
            </div>
          </form>

          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <button
              type="button"
              onClick={toggleTheme}
              className="adm-icon-circle"
              aria-label={theme === "dark" ? (isAr ? "الوضع الفاتح" : "Light mode") : (isAr ? "الوضع الداكن" : "Dark mode")}
              title={theme === "dark" ? (isAr ? "الوضع الفاتح" : "Light mode") : (isAr ? "الوضع الداكن" : "Dark mode")}
            >
              {theme === "dark" ? <SunIcon size={17} /> : <MoonIcon size={17} />}
            </button>

            <button
              type="button"
              onClick={toggleLocale}
              className="adm-pill-btn adm-pill-btn--sm"
              style={{ minWidth: 42, padding: "0 11px" }}
            >
              {isAr ? "EN" : "ع"}
            </button>

            <button
              type="button"
              onClick={() => selectTab("waiting")}
              className="adm-icon-circle"
              aria-label={isAr ? "التنبيهات" : "Notifications"}
            >
              <BellIcon size={17} />
              {(waitingTotal > 0 || alerts.length > 0) && <span className="adm-notif-dot" />}
            </button>

            <button
              type="button"
              onClick={() => selectTab("settings")}
              className="adm-profile-chip"
              style={{ cursor: "pointer" }}
            >
              <span className="adm-profile-chip__avatar">{adminInitial}</span>
              <span className="adm-profile-chip__meta" style={{ textAlign: "start" }}>
                <span style={{ fontSize: 12.5, fontWeight: 700, color: "var(--fg)", maxWidth: 140, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                  {email.split("@")[0]}
                </span>
                <span style={{ fontSize: 11, color: "var(--fg-muted)" }}>
                  {isAr ? "مدير المتجر" : "Store Admin"}
                </span>
              </span>
            </button>
          </div>
        </header>

        {/* Page Content */}
        <main className="adm-content">
          {error && (
            <div role="alert" className="adm-login__error-box" style={{ marginBottom: 0 }}>
              <span>{error}</span>
            </div>
          )}

          {editingFabric ? (
            <FabricForm
              fabric={editingFabric}
              onCancel={() => {
                setEditingFabric(null);
                loadFabrics(fabricPage.page);
              }}
              onSaved={() => {
                setEditingFabric(null);
                loadFabrics(fabricPage.page);
              }}
            />
          ) : tab === "overview" ? (
            <>
              {/* Overview Header */}
              <div className="adm-page-head">
                <div>
                  <h1 className="adm-page-title">{isAr ? "نظرة عامة على المتجر" : "Store Overview"}</h1>
                  <p className="adm-page-sub">
                    {isAr
                      ? `ملخص المبيعات والطلبات ومزامنة المخزون — ${new Date().toLocaleDateString("ar-EG", { dateStyle: "full" })}`
                      : `Sales, orders & inventory sync summary — ${new Date().toLocaleDateString("en-US", { dateStyle: "full" })}`}
                  </p>
                </div>
                <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
                  <button type="button" onClick={() => exportOrdersCsv(orders)} className="adm-pill-btn">
                    {isAr ? "تصدير التقرير" : "Export Report"}
                  </button>
                  <button type="button" onClick={() => selectTab("fabrics")} className="adm-pill-btn adm-pill-btn--primary">
                    {isAr ? "+ إدارة / ربط قماش" : "+ Manage / Link Fabric"}
                  </button>
                </div>
              </div>

              {/* 4 KPI Cards */}
              <div className="adm-kpi-grid">
                <div className="adm-kpi-card">
                  <div className="adm-kpi-card__top">
                    <span>{isAr ? "إجمالي المبيعات (الشهر)" : "Monthly Sales"}</span>
                    <span className="adm-kpi-card__icon"><CurrencyIcon size={16} /></span>
                  </div>
                  <div className="adm-kpi-card__value">{formatPrice(monthSales, locale)}</div>
                  <div className="adm-kpi-card__foot">
                    <span className="adm-status adm-status--nodot adm-status--success">
                      {orders.length} {isAr ? "طلب مسجل" : "orders"}
                    </span>
                  </div>
                </div>

                <div className="adm-kpi-card">
                  <div className="adm-kpi-card__top">
                    <span>{isAr ? "الطلبات الجديدة" : "Recent Orders"}</span>
                    <span className="adm-kpi-card__icon"><ReceiptIcon size={16} /></span>
                  </div>
                  <div className="adm-kpi-card__value">
                    {orders.length} {isAr ? "طلب" : ""}
                  </div>
                  <div className="adm-kpi-card__foot">
                    <span className="adm-status adm-status--nodot adm-status--warning">
                      {pendingOrdersCount} {isAr ? "قيد التأكيد" : "pending"}
                    </span>
                    <span>{isAr ? "القاهرة والجيزة" : "Cairo & Giza"}</span>
                  </div>
                </div>

                <div className="adm-kpi-card">
                  <div className="adm-kpi-card__top">
                    <span>{isAr ? "الأقمشة المعروضة" : "Listed Fabrics"}</span>
                    <span className="adm-kpi-card__icon"><CubeIcon size={16} /></span>
                  </div>
                  <div className="adm-kpi-card__value">
                    {listedFabricsCount} {isAr ? "قماش" : ""}
                  </div>
                  <div className="adm-kpi-card__foot">
                    <span className="adm-status adm-status--nodot adm-status--warning">
                      {lowStockFabrics.length} {isAr ? "منخفض" : "low"}
                    </span>
                    <span>{isAr ? "متزامنة مع نظام المحل" : "Shop-synced"}</span>
                  </div>
                </div>

                <div className="adm-kpi-card">
                  <div className="adm-kpi-card__top">
                    <span>{isAr ? "طلبات التنبيه بالانتظار" : "Waiting Customers"}</span>
                    <span className="adm-kpi-card__icon"><BellIcon size={16} /></span>
                  </div>
                  <div className="adm-kpi-card__value">
                    {waitingTotal} {isAr ? "عميل" : ""}
                  </div>
                  <div className="adm-kpi-card__foot">
                    <span className="adm-status adm-status--nodot adm-status--info">
                      {fabrics.filter((f) => f.waitingForStock > 0).length} {isAr ? "أقمشة" : "fabrics"}
                    </span>
                    <span>{isAr ? "واتساب / بريد إلكتروني" : "WhatsApp / Email"}</span>
                  </div>
                </div>
              </div>

              {/* Middle Split: 7-day Chart + Inventory Alerts */}
              <div className="adm-dash-split">
                <section className="adm-card">
                  <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: 12, flexWrap: "wrap" }}>
                    <div>
                      <h2 style={{ fontSize: 16.5, fontWeight: 700, color: "var(--fg)" }}>
                        {isAr ? "حركة المبيعات والطلبات" : "Sales & Orders Activity"}
                      </h2>
                      <p style={{ fontSize: 12.5, color: "var(--fg-muted)", marginTop: 4 }}>
                        {formatPrice(weekTotal, locale)} {isAr ? "إجمالي الأسبوع" : "weekly total"} • {weekOrdersCount}{" "}
                        {isAr ? "طلب" : "orders"}
                      </p>
                    </div>
                    <div className="adm-chips">
                      <button
                        type="button"
                        aria-pressed={chartRange === "7d"}
                        onClick={() => setChartRange("7d")}
                        className="adm-chip"
                        style={{ minHeight: 32, fontSize: 12 }}
                      >
                        {isAr ? "آخر 7 أيام" : "Last 7 days"}
                      </button>
                      <button
                        type="button"
                        aria-pressed={chartRange === "30d"}
                        onClick={() => setChartRange("30d")}
                        className="adm-chip"
                        style={{ minHeight: 32, fontSize: 12 }}
                      >
                        {isAr ? "30 يوم" : "30 days"}
                      </button>
                    </div>
                  </div>

                  <div className="adm-chart-bars">
                    {chartData.map((d) => {
                      const pct = d.total > 0 ? Math.max(14, Math.round((d.total / maxChartVal) * 100)) : 10;
                      const isPeak = d.total > 0 && d.total === maxChartVal;
                      return (
                        <div key={d.label} className="adm-chart-col">
                          <span className="adm-chart-col__val">{d.total > 0 ? d.total.toLocaleString() : "0"}</span>
                          <div
                            className={`adm-chart-col__bar ${isPeak ? "adm-chart-col__bar--peak" : ""}`}
                            style={{ height: `${pct}%` }}
                          />
                          <span className="adm-chart-col__label">{d.label}</span>
                        </div>
                      );
                    })}
                  </div>
                </section>

                <section className="adm-card" style={{ display: "flex", flexDirection: "column", gap: 12 }}>
                  <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8 }}>
                    <h2 style={{ fontSize: 16.5, fontWeight: 700, color: "var(--fg)" }}>
                      {isAr ? "تنبيهات المخزون والنظام" : "Inventory & System Alerts"}
                    </h2>
                    <span className="adm-status adm-status--nodot adm-status--warning">
                      {alerts.length} {isAr ? "إجراءات" : "actions"}
                    </span>
                  </div>

                  {alerts.length === 0 ? (
                    <p style={{ fontSize: 13.5, color: "var(--fg-muted)", paddingBlock: 24, textAlign: "center" }}>
                      {isAr ? "كل الأقمشة والمخزون في حالة ممتازة." : "All fabrics and stock levels look healthy."}
                    </p>
                  ) : (
                    alerts.map((a) => (
                      <div key={a.id} className="adm-alert-row">
                        <div>
                          <div style={{ fontSize: 13.5, fontWeight: 700, color: "var(--fg)" }}>{a.title}</div>
                          <div
                            style={{
                              fontSize: 12,
                              marginTop: 2,
                              color:
                                a.tone === "error"
                                  ? "var(--color-error)"
                                  : a.tone === "info"
                                    ? "var(--color-info)"
                                    : "var(--color-warning)",
                            }}
                          >
                            {a.subtitle}
                          </div>
                        </div>
                        <button type="button" onClick={a.onAction} className="adm-pill-btn adm-pill-btn--sm">
                          {a.actionLabel}
                        </button>
                      </div>
                    ))
                  )}
                </section>
              </div>

              {/* Recent Orders */}
              <section className="adm-card" style={{ display: "flex", flexDirection: "column", gap: 14 }}>
                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10 }}>
                  <h2 style={{ fontSize: 17, fontWeight: 700, color: "var(--fg)" }}>
                    {isAr ? "أحدث الطلبات" : "Recent Orders"}
                  </h2>
                  <button
                    type="button"
                    onClick={() => selectTab("orders")}
                    style={{ background: "none", border: 0, color: "var(--fg-muted)", fontSize: 13, cursor: "pointer", fontFamily: "inherit" }}
                  >
                    {isAr ? "عرض جميع الطلبات ←" : "View all orders →"}
                  </button>
                </div>

                {orders.length === 0 ? (
                  <p style={{ textAlign: "center", color: "var(--fg-muted)", padding: 24 }}>
                    {isAr ? "لا توجد طلبات مسجلة بعد." : "No orders yet."}
                  </p>
                ) : (
                  <>
                    <div className="adm-table-wrap">
                      <table className="adm-table">
                        <thead>
                          <tr>
                            <th>{isAr ? "رقم الطلب" : "Order"}</th>
                            <th>{isAr ? "العميل" : "Customer"}</th>
                            <th>{isAr ? "المنطقة" : "Area"}</th>
                            <th>{isAr ? "القماش والأمتار" : "Fabric & Meters"}</th>
                            <th>{isAr ? "طريقة الدفع" : "Payment"}</th>
                            <th>{isAr ? "الإجمالي" : "Total"}</th>
                            <th>{isAr ? "الحالة" : "Status"}</th>
                            <th>{isAr ? "إجراء" : "Action"}</th>
                          </tr>
                        </thead>
                        <tbody>
                          {orders.slice(0, 5).map((o) => {
                            const st = statusMeta(o.status);
                            const firstItem = o.items[0];
                            const gov = isAr ? o.governorateLabel?.ar : o.governorateLabel?.en;
                            return (
                              <tr key={o.id}>
                                <td style={{ direction: "ltr", whiteSpace: "nowrap", fontWeight: 600, color: "var(--fg)" }}>
                                  #{o.id}
                                </td>
                                <td style={{ color: "var(--fg)", fontWeight: 600 }}>{o.name}</td>
                                <td>{[o.area, gov].filter(Boolean).join(isAr ? "، " : ", ") || "—"}</td>
                                <td>
                                  {firstItem
                                    ? `${isAr ? firstItem.fabricNameAr || firstItem.fabricNameEn : firstItem.fabricNameEn || firstItem.fabricNameAr} • ${firstItem.meters} ${isAr ? "م" : "m"}`
                                    : "—"}
                                </td>
                                <td>{paymentLabel(o.paymentMethod, isAr)}</td>
                                <td style={{ color: "var(--fg)", fontWeight: 700, whiteSpace: "nowrap" }}>
                                  {o.total > 0 ? formatPrice(o.total, locale) : "—"}
                                </td>
                                <td>
                                  <span className={`adm-status adm-status--${st.tone}`}>
                                    {isAr ? st.ar : st.en}
                                  </span>
                                </td>
                                <td>
                                  <button type="button" onClick={() => setSelectedOrder(o)} className="adm-pill-btn adm-pill-btn--sm">
                                    {isAr ? "التفاصيل" : "Details"}
                                  </button>
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>

                    <div className="adm-mobile-list">
                      {orders.slice(0, 5).map((o) => {
                        const st = statusMeta(o.status);
                        const gov = isAr ? o.governorateLabel?.ar : o.governorateLabel?.en;
                        return (
                          <div key={o.id} className="adm-card adm-card--compact" style={{ background: "var(--bg)", display: "flex", flexDirection: "column", gap: 8 }}>
                            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8 }}>
                              <strong style={{ color: "var(--fg)", fontSize: 14 }}>
                                {o.name} • #{o.id}
                              </strong>
                              <span className={`adm-status adm-status--${st.tone}`}>{isAr ? st.ar : st.en}</span>
                            </div>
                            <div style={{ fontSize: 12.5, color: "var(--fg-muted)" }}>
                              {[o.area, gov].filter(Boolean).join(isAr ? "، " : ", ")}
                            </div>
                            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                              <span style={{ color: "var(--fg)", fontWeight: 700 }}>
                                {o.total > 0 ? formatPrice(o.total, locale) : "—"} ({paymentLabel(o.paymentMethod, isAr)})
                              </span>
                              <button
                                type="button"
                                onClick={() => setSelectedOrder(o)}
                                style={{ background: "none", border: 0, color: "var(--fg)", fontWeight: 700, cursor: "pointer", fontFamily: "inherit" }}
                              >
                                {isAr ? "التفاصيل ←" : "Details →"}
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </>
                )}
              </section>
            </>
          ) : tab === "fabrics" ? (
            <>
              <div className="adm-page-head">
                <div>
                  <h1 className="adm-page-title">{isAr ? "إدارة الأقمشة والمخزون" : "Fabrics & Inventory"}</h1>
                  <p className="adm-page-sub">
                    {isAr
                      ? `${fabrics.length} قماش مسجل • الأسعار والأمتار المتاحة تتزامن تلقائياً من نظام المحل`
                      : `${fabrics.length} fabrics • Prices & available meters sync automatically from the shop system.`}
                  </p>
                </div>
              </div>

              {/* Sync Notice Banner */}
              <div className="adm-alert-row" style={{ background: "var(--bg-card)" }}>
                <span style={{ fontSize: 13, color: "var(--fg-body)" }}>
                  {isAr
                    ? "فعّل خيار «إظهار على الموقع» من نظام المحل ليظهر القماش هنا تلقائياً — عدّل الصور والوصف والمواصفات من هنا."
                    : "Turn on \"Show on website\" in the shop system for a fabric to appear here automatically — edit photos, descriptions, and specs here."}
                </span>
                <span style={{ fontSize: 12, color: "var(--color-success)", whiteSpace: "nowrap", fontWeight: 600 }}>
                  {isAr ? "المزامنة مفعّلة" : "Live sync"}
                </span>
              </div>

              {/* Search & Category Chips */}
              <div className="adm-filters">
                <div className="adm-chips">
                  <button
                    type="button"
                    aria-pressed={fabricFilter === "all"}
                    onClick={() => setFabricFilter("all")}
                    className="adm-chip"
                  >
                    {isAr ? `الكل (${fabrics.length})` : `All (${fabrics.length})`}
                  </button>
                  {fabricCategories.map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      aria-pressed={fabricFilter === cat}
                      onClick={() => setFabricFilter(cat)}
                      className="adm-chip"
                    >
                      {cat}
                    </button>
                  ))}
                  <button
                    type="button"
                    aria-pressed={fabricFilter === "low"}
                    onClick={() => setFabricFilter("low")}
                    className="adm-chip"
                  >
                    {isAr ? `مخزون منخفض (${lowStockFabrics.length})` : `Low Stock (${lowStockFabrics.length})`}
                  </button>
                </div>

                <div style={{ width: "min(280px, 100%)" }}>
                  <input
                    type="search"
                    className="adm-input"
                    style={{ minHeight: 38, borderRadius: 999 }}
                    placeholder={isAr ? "ابحث بالاسم أو كود SKU..." : "Search by name or SKU..."}
                    value={fabricSearch}
                    onChange={(e) => setFabricSearch(e.target.value)}
                  />
                </div>
              </div>

              <section className="adm-card">
                {loading ? (
                  <p style={{ textAlign: "center", color: "var(--fg-muted)", padding: 24 }}>
                    {isAr ? "جارٍ تحميل الأقمشة..." : "Loading fabrics..."}
                  </p>
                ) : filteredFabrics.length === 0 ? (
                  <p style={{ textAlign: "center", color: "var(--fg-muted)", padding: 24 }}>
                    {isAr ? "لا توجد أقمشة مطابقة للتصفية." : "No fabrics match the current filter."}
                  </p>
                ) : (
                  <>
                    <div className="adm-table-wrap">
                      <table className="adm-table">
                        <thead>
                          <tr>
                            <th>{isAr ? "القماش والتصنيف" : "Fabric & Category"}</th>
                            <th>{isAr ? "نظام المحل (SKU)" : "Shop SKU"}</th>
                            <th>{isAr ? "السعر / متر" : "Price / m"}</th>
                            <th>{isAr ? "المتاح (متر)" : "Available"}</th>
                            <th>{isAr ? "الحالة" : "Status"}</th>
                            <th>{isAr ? "المنتظرون" : "Waiting"}</th>
                            <th>{isAr ? "بالموقع" : "Listed"}</th>
                            <th>{isAr ? "إجراءات" : "Actions"}</th>
                          </tr>
                        </thead>
                        <tbody>
                          {filteredFabrics.map((f) => {
                            const soldOut = f.system && f.system.availableMeters <= 0;
                            const lowStock = f.system && f.system.availableMeters > 0 && f.system.availableMeters < 10;
                            const swatch = COLOR_SWATCHES[f.color.toLowerCase()] ?? "var(--border)";
                            return (
                              <tr key={f.id}>
                                <td>
                                  <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                                    <span
                                      style={{
                                        width: 28,
                                        height: 28,
                                        borderRadius: "50%",
                                        background: swatch,
                                        border: "1px solid var(--border-subtle)",
                                        flexShrink: 0,
                                      }}
                                    />
                                    <div>
                                      <div style={{ color: "var(--fg)", fontWeight: 700 }}>
                                        {isAr ? f.nameAr || f.nameEn : f.nameEn || f.nameAr}
                                      </div>
                                      <div style={{ fontSize: 12, color: "var(--fg-muted)" }}>
                                        {[
                                          f.system?.typeName,
                                          isAr ? f.materialLabel.ar : f.materialLabel.en,
                                          isAr ? f.patternLabel.ar : f.patternLabel.en,
                                        ]
                                          .filter(Boolean)
                                          .join(" • ")}
                                      </div>
                                    </div>
                                  </div>
                                </td>
                                <td style={{ direction: "ltr", color: f.system ? "var(--fg-body)" : "var(--color-info)" }}>
                                  {f.system ? f.system.sku : (isAr ? "غير مرتبط" : "Unlinked")}
                                </td>
                                <td style={{ whiteSpace: "nowrap", color: f.effectivePricePerMeter > 0 ? "var(--fg)" : "var(--color-warning)" }}>
                                  <div>
                                    {f.effectivePricePerMeter > 0
                                      ? formatPrice(f.effectivePricePerMeter, locale)
                                      : (isAr ? "عند الاستفسار" : "On inquiry")}
                                  </div>
                                  {f.websitePricePerMeter != null && (
                                    <div style={{ fontSize: 11, color: "var(--fg-muted)", marginTop: 2 }}>
                                      {isAr ? "سعر مخصص للموقع" : "Website override"}
                                    </div>
                                  )}
                                </td>
                                <td style={{ whiteSpace: "nowrap", color: soldOut ? "var(--color-error)" : lowStock ? "var(--color-warning)" : "var(--fg)" }}>
                                  {f.system ? `${f.system.availableMeters} ${isAr ? "م" : "m"}` : "—"}
                                </td>
                                <td>
                                  {!f.system ? (
                                    <span className="adm-status adm-status--warning">{isAr ? "قيد الانتظار" : "Unlinked"}</span>
                                  ) : soldOut ? (
                                    <span className="adm-status adm-status--error">{isAr ? "نفد" : "Sold out"}</span>
                                  ) : lowStock ? (
                                    <span className="adm-status adm-status--warning">{isAr ? "مخزون منخفض" : "Low stock"}</span>
                                  ) : f.listed ? (
                                    <span className="adm-status adm-status--success">{isAr ? "معروض بالموقع" : "Listed"}</span>
                                  ) : (
                                    <span className="adm-status adm-status--neutral">{isAr ? "مخفي" : "Hidden"}</span>
                                  )}
                                </td>
                                <td style={{ color: f.waitingForStock > 0 ? "var(--color-error)" : "var(--fg-muted)", fontWeight: 700 }}>
                                  {f.waitingForStock > 0 ? f.waitingForStock : "—"}
                                </td>
                                <td>
                                  <span className="adm-switch" data-checked={f.listed} data-readonly="true" aria-label={f.listed ? "Listed" : "Hidden"}>
                                    <span className="adm-switch__thumb" />
                                  </span>
                                </td>
                                <td>
                                  <div style={{ display: "flex", gap: 8 }}>
                                    <button type="button" onClick={() => setEditingFabric(f)} className="adm-pill-btn adm-pill-btn--sm">
                                      {isAr ? "تعديل" : "Edit"}
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => deleteFabric(f.id)}
                                      className="adm-pill-btn adm-pill-btn--sm adm-pill-btn--danger"
                                    >
                                      {isAr ? "حذف" : "Delete"}
                                    </button>
                                  </div>
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>

                    <div className="adm-mobile-list">
                      {filteredFabrics.map((f) => {
                        const soldOut = f.system && f.system.availableMeters <= 0;
                        const lowStock = f.system && f.system.availableMeters > 0 && f.system.availableMeters < 10;
                        const swatch = COLOR_SWATCHES[f.color.toLowerCase()] ?? "var(--border)";
                        return (
                          <div key={f.id} className="adm-card adm-card--compact" style={{ background: "var(--bg)", display: "flex", flexDirection: "column", gap: 10 }}>
                            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10 }}>
                              <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                                <span style={{ width: 28, height: 28, borderRadius: "50%", background: swatch, border: "1px solid var(--border-subtle)" }} />
                                <div>
                                  <div style={{ color: "var(--fg)", fontWeight: 700 }}>
                                    {isAr ? f.nameAr || f.nameEn : f.nameEn || f.nameAr}
                                  </div>
                                  <div style={{ fontSize: 12, color: "var(--fg-muted)" }}>
                                    {f.system
                                      ? `${f.system.sku} • ${f.effectivePricePerMeter > 0 ? formatPrice(f.effectivePricePerMeter, locale) : (isAr ? "عند الاستفسار" : "On inquiry")}`
                                      : (isAr ? "غير مرتبط" : "Unlinked")}
                                  </div>
                                </div>
                              </div>
                              <span className={`adm-status ${soldOut ? "adm-status--error" : lowStock ? "adm-status--warning" : "adm-status--success"}`}>
                                {soldOut ? (isAr ? "نفد" : "Out") : lowStock ? (isAr ? "منخفض" : "Low") : (isAr ? "معروض" : "Listed")}
                              </span>
                            </div>
                            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                              <span style={{ fontSize: 12.5, color: "var(--fg-muted)" }}>
                                {isAr ? "المتاح:" : "Stock:"} {f.system ? `${f.system.availableMeters} ${isAr ? "م" : "m"}` : "—"}
                              </span>
                              <button type="button" onClick={() => setEditingFabric(f)} className="adm-pill-btn adm-pill-btn--sm">
                                {isAr ? "تعديل العرض والصور" : "Edit Display & Photos"}
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>

                    <Pager {...fabricPage} onPage={loadFabrics} />
                  </>
                )}
              </section>
            </>
          ) : tab === "orders" ? (
            <>
              <div className="adm-page-head">
                <div>
                  <h1 className="adm-page-title">{isAr ? "إدارة الطلبات" : "Orders Management"}</h1>
                  <p className="adm-page-sub">
                    {isAr
                      ? "التوصيل داخل القاهرة والجيزة — يتم تأكيد كل طلب ورسوم التوصيل هاتفياً"
                      : "Delivery in Cairo & Giza — every order and delivery fee is confirmed by phone."}
                  </p>
                </div>
                <button type="button" onClick={() => exportOrdersCsv(orders)} className="adm-pill-btn">
                  {isAr ? "تصدير الطلبات CSV" : "Export Orders CSV"}
                </button>
              </div>

              {/* 5 Pipeline Counters */}
              <div className="adm-kpi-grid--5">
                {[
                  { code: "pending", ar: "قيد الانتظار", en: "Pending", color: "var(--color-warning)" },
                  { code: "preparing", ar: "جاري التجهيز", en: "Preparing", color: "var(--color-info)" },
                  { code: "out_for_delivery", ar: "خرج للتوصيل", en: "Out for delivery", color: "var(--fg)" },
                  { code: "delivered", ar: "تم التوصيل", en: "Delivered", color: "var(--color-success)" },
                  { code: "cancelled", ar: "ملغي", en: "Cancelled", color: "var(--color-error)" },
                ].map((s) => {
                  const count = orders.filter((o) => o.status === s.code).length;
                  const active = orderStatusFilter === s.code;
                  return (
                    <button
                      key={s.code}
                      type="button"
                      onClick={() => setOrderStatusFilter(active ? "all" : s.code)}
                      className="adm-kpi-card"
                      style={{
                        cursor: "pointer",
                        textAlign: "start",
                        borderColor: active ? "var(--fg)" : "var(--border-subtle)",
                      }}
                    >
                      <div className="adm-kpi-card__top">{isAr ? s.ar : s.en}</div>
                      <div className="adm-kpi-card__value" style={{ color: s.color }}>{count}</div>
                    </button>
                  );
                })}
              </div>

              {/* Filters + Search */}
              <div className="adm-filters">
                <div className="adm-chips">
                  {[
                    { id: "all", ar: `الكل (${orders.length})`, en: `All (${orders.length})` },
                    { id: "cod", ar: "الدفع عند الاستلام", en: "COD" },
                    { id: "wallet", ar: "محفظة إلكترونية", en: "Wallet" },
                    { id: "cairo", ar: "القاهرة", en: "Cairo" },
                    { id: "giza", ar: "الجيزة", en: "Giza" },
                  ].map((chip) => (
                    <button
                      key={chip.id}
                      type="button"
                      aria-pressed={orderQuickFilter === chip.id}
                      onClick={() => {
                        setOrderQuickFilter(chip.id);
                        if (chip.id === "all") setOrderStatusFilter("all");
                      }}
                      className="adm-chip"
                    >
                      {isAr ? chip.ar : chip.en}
                    </button>
                  ))}
                </div>

                <div style={{ width: "min(280px, 100%)" }}>
                  <input
                    type="search"
                    className="adm-input"
                    style={{ minHeight: 38, borderRadius: 999 }}
                    placeholder={isAr ? "ابحث برقم الطلب أو رقم الموبايل..." : "Search order ID or phone..."}
                    value={orderSearch}
                    onChange={(e) => setOrderSearch(e.target.value)}
                  />
                </div>
              </div>

              <section className="adm-card">
                {filteredOrders.length === 0 ? (
                  <p style={{ textAlign: "center", color: "var(--fg-muted)", padding: 28 }}>
                    {isAr ? "لا توجد طلبات مطابقة للتصفية." : "No orders match your filters."}
                  </p>
                ) : (
                  <>
                    <div className="adm-table-wrap">
                      <table className="adm-table">
                        <thead>
                          <tr>
                            <th>{isAr ? "رقم الطلب" : "Order"}</th>
                            <th>{isAr ? "العميل" : "Customer"}</th>
                            <th>{isAr ? "الموبايل" : "Phone"}</th>
                            <th>{isAr ? "المنطقة" : "Area"}</th>
                            <th>{isAr ? "الدفع" : "Payment"}</th>
                            <th>{isAr ? "الإجمالي" : "Total"}</th>
                            <th>{isAr ? "الحالة" : "Status"}</th>
                            <th>{isAr ? "إجراء" : "Action"}</th>
                          </tr>
                        </thead>
                        <tbody>
                          {filteredOrders.map((o) => {
                            const st = statusMeta(o.status);
                            const gov = isAr ? o.governorateLabel?.ar : o.governorateLabel?.en;
                            return (
                              <tr key={o.id}>
                                <td style={{ direction: "ltr", whiteSpace: "nowrap", fontWeight: 600, color: "var(--fg)" }}>
                                  #{o.id}
                                </td>
                                <td style={{ color: "var(--fg)", fontWeight: 600 }}>{o.name}</td>
                                <td style={{ direction: "ltr", whiteSpace: "nowrap" }}>
                                  {o.phone ? <a href={`tel:${o.phone}`} style={{ color: "var(--fg-body)" }}>{o.phone}</a> : "—"}
                                </td>
                                <td>{[o.area, gov].filter(Boolean).join(isAr ? "، " : ", ") || "—"}</td>
                                <td>{paymentLabel(o.paymentMethod, isAr)}</td>
                                <td style={{ color: "var(--fg)", fontWeight: 700, whiteSpace: "nowrap" }}>
                                  {o.total > 0 ? formatPrice(o.total, locale) : "—"}
                                </td>
                                <td>
                                  <span className={`adm-status adm-status--${st.tone}`}>
                                    {isAr ? st.ar : st.en}
                                  </span>
                                </td>
                                <td>
                                  <button type="button" onClick={() => setSelectedOrder(o)} className="adm-pill-btn adm-pill-btn--sm">
                                    {isAr ? "التفاصيل" : "Details"}
                                  </button>
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>

                    <div className="adm-mobile-list">
                      {filteredOrders.map((o) => {
                        const st = statusMeta(o.status);
                        const gov = isAr ? o.governorateLabel?.ar : o.governorateLabel?.en;
                        return (
                          <div key={o.id} className="adm-card adm-card--compact" style={{ background: "var(--bg)", display: "flex", flexDirection: "column", gap: 8 }}>
                            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8 }}>
                              <strong style={{ color: "var(--fg)" }}>{o.name} • #{o.id}</strong>
                              <span className={`adm-status adm-status--${st.tone}`}>{isAr ? st.ar : st.en}</span>
                            </div>
                            <div style={{ fontSize: 12.5, color: "var(--fg-muted)" }}>
                              {o.phone} • {[o.area, gov].filter(Boolean).join(isAr ? "، " : ", ")}
                            </div>
                            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                              <span style={{ color: "var(--fg)", fontWeight: 700 }}>
                                {o.total > 0 ? formatPrice(o.total, locale) : "—"} ({paymentLabel(o.paymentMethod, isAr)})
                              </span>
                              <button
                                type="button"
                                onClick={() => setSelectedOrder(o)}
                                style={{ background: "none", border: 0, color: "var(--fg)", fontWeight: 700, cursor: "pointer", fontFamily: "inherit" }}
                              >
                                {isAr ? "عرض التفاصيل ←" : "View Details →"}
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>

                    <Pager {...orderPage} onPage={loadOrders} />
                  </>
                )}
              </section>
            </>
          ) : tab === "featured" ? (
            <FeaturedFabricsPanel fabrics={fabrics} onError={handleError} />
          ) : tab === "waiting" ? (
            <BackInStockPanel onError={handleError} onCountChange={setWaitingTotal} />
          ) : tab === "categories" ? (
            <CategoriesView fabrics={fabrics} />
          ) : tab === "customers" ? (
            <CustomersView orders={orders} />
          ) : tab === "offers" ? (
            <OffersView />
          ) : (
            <SettingsView email={email} />
          )}
        </main>
      </div>

      {/* Mobile Bottom Navigation */}
      <nav className="adm-bottom-nav" aria-label={isAr ? "التنقل السريع" : "Quick navigation"}>
        <button
          type="button"
          className="adm-bottom-nav__btn"
          aria-current={tab === "overview" ? "page" : undefined}
          onClick={() => selectTab("overview")}
        >
          <HomeIcon size={20} />
          <span>{isAr ? "نظرة عامة" : "Overview"}</span>
        </button>
        <button
          type="button"
          className="adm-bottom-nav__btn"
          aria-current={tab === "fabrics" ? "page" : undefined}
          onClick={() => selectTab("fabrics")}
        >
          <CubeIcon size={20} />
          <span>{isAr ? "الأقمشة" : "Fabrics"}</span>
        </button>
        <button
          type="button"
          className="adm-bottom-nav__btn"
          aria-current={tab === "orders" ? "page" : undefined}
          onClick={() => selectTab("orders")}
        >
          <ReceiptIcon size={20} />
          <span>{isAr ? "الطلبات" : "Orders"}</span>
        </button>
        <button
          type="button"
          className="adm-bottom-nav__btn"
          aria-current={tab === "waiting" ? "page" : undefined}
          onClick={() => selectTab("waiting")}
        >
          <BellIcon size={20} />
          <span>{isAr ? "التنبيهات" : "Alerts"}</span>
        </button>
        <button
          type="button"
          className="adm-bottom-nav__btn"
          onClick={() => setMobileMenuOpen(true)}
        >
          <ListIcon size={20} />
          <span>{isAr ? "المزيد" : "More"}</span>
        </button>
      </nav>

      {/* Order Detail Slide-Over Drawer */}
      {selectedOrder && (
        <OrderDetailDrawer
          order={selectedOrder}
          onClose={() => setSelectedOrder(null)}
          onError={handleError}
          onUpdated={(updated) => {
            setSelectedOrder(updated);
            setOrders((prev) => prev.map((o) => (o.id === updated.id ? updated : o)));
          }}
        />
      )}
    </div>
  );
}

function Pager({
  page,
  totalPages,
  onPage,
}: {
  page: number;
  totalPages: number;
  onPage: (page: number) => void;
}) {
  if (totalPages <= 1) return null;
  return (
    <div style={{ display: "flex", gap: 10, justifyContent: "center", alignItems: "center", marginTop: 14 }}>
      <button type="button" className="adm-pill-btn adm-pill-btn--sm" disabled={page <= 1} onClick={() => onPage(page - 1)}>
        ‹
      </button>
      <span style={{ color: "var(--fg-muted)", fontSize: 13 }}>
        {page} / {totalPages}
      </span>
      <button type="button" className="adm-pill-btn adm-pill-btn--sm" disabled={page >= totalPages} onClick={() => onPage(page + 1)}>
        ›
      </button>
    </div>
  );
}

export { ORDER_STATUS_OPTIONS };
