import { apiRequest } from "@/lib/api/client";
import type { components } from "@/lib/api/schema";
import type { PagedResult } from "@/lib/api/types";

export type Order = components["schemas"]["OrderDto"];
export type AdminFabric = components["schemas"]["AdminFabricDto"];
export type SystemFabric = components["schemas"]["SystemFabricDto"];
export type UpdateFabricDisplayRequest = components["schemas"]["UpdateFabricDisplayRequest"];
export type BackInStockFabric = components["schemas"]["BackInStockFabricDto"];
export type NotificationSettings = components["schemas"]["NotificationSettingsDto"];
export type AdminFeaturedFabrics = components["schemas"]["AdminFeaturedFabricsDto"];
export type FeaturedFabricBestseller = components["schemas"]["FeaturedFabricBestsellerDto"];

const base = "/api/v1/admin";

export const adminService = {
  listFabrics: (page = 1, pageSize = 100) =>
    apiRequest<PagedResult<AdminFabric>>(`${base}/fabrics`, { query: { page, pageSize } }),

  getFeaturedFabrics: () =>
    apiRequest<AdminFeaturedFabrics>(`${base}/featured-fabrics`),

  updateFeaturedFabrics: (fabricIds: string[]) =>
    apiRequest<AdminFeaturedFabrics>(`${base}/featured-fabrics`, { method: "PUT", body: { fabricIds } }),

  updateDisplay: (id: string, fabric: UpdateFabricDisplayRequest) =>
    apiRequest<AdminFabric>(`${base}/fabrics/${encodeURIComponent(id)}/display`, { method: "PUT", body: fabric }),

  link: (id: string, systemFabricId: number | null) =>
    apiRequest<AdminFabric>(`${base}/fabrics/${encodeURIComponent(id)}/link`, { method: "PUT", body: { systemFabricId } }),

  listSystemFabrics: (search?: string) =>
    apiRequest<SystemFabric[]>(`${base}/system-fabrics`, { query: { search } }),

  backInStock: () => apiRequest<BackInStockFabric[]>(`${base}/back-in-stock`),

  notificationSettings: () => apiRequest<NotificationSettings>(`${base}/notification-settings`),

  setNotificationChannel: (channel: "email" | "whatsapp") =>
    apiRequest<NotificationSettings>(`${base}/notification-settings`, { method: "PUT", body: { channel } }),

  deleteFabric: (id: string) =>
    apiRequest<void>(`${base}/fabrics/${encodeURIComponent(id)}`, { method: "DELETE" }),

  listOrders: (page = 1, pageSize = 50) =>
    apiRequest<PagedResult<Order>>(`${base}/orders`, { query: { page, pageSize } }),

  updateOrderStatus: (id: string, status: string) =>
    apiRequest<Order>(`${base}/orders/${encodeURIComponent(id)}/status`, { method: "PUT", body: { status } }),

  uploadImage: (file: File) => {
    const form = new FormData();
    form.append("file", file);
    return apiRequest<{ url: string }>(`${base}/uploads`, { method: "POST", body: form });
  },
};
