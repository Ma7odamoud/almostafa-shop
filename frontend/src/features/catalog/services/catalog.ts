import { apiRequest } from "@/lib/api/client";
import type { components } from "@/lib/api/schema";
import type { PagedResult } from "@/lib/api/types";
import type { Fabric, FabricFacets, FabricListParams, FabricSummary } from "../types";

export type FeaturedFabricsResponse = components["schemas"]["FeaturedFabricsDto"];

export const catalogService = {
  list: (params: FabricListParams = {}, signal?: AbortSignal) =>
    apiRequest<PagedResult<FabricSummary>>("/api/v1/fabrics", { query: { ...params }, signal }),

  featured: (signal?: AbortSignal) =>
    apiRequest<FeaturedFabricsResponse>("/api/v1/fabrics/featured", { signal }),

  get: (id: string, signal?: AbortSignal) =>
    apiRequest<Fabric>(`/api/v1/fabrics/${encodeURIComponent(id)}`, { signal }),

  facets: (signal?: AbortSignal) => apiRequest<FabricFacets>("/api/v1/fabrics/facets", { signal }),

  notifyMe: (id: string, body: { phone: string; email: string | null; consent: boolean }) =>
    apiRequest<{ channel: string; alreadyWaiting: boolean }>(`/api/v1/fabrics/${encodeURIComponent(id)}/notify-me`, { method: "POST", body }),

  unsubscribe: (token: string) =>
    apiRequest<{ fabricNameAr: string; fabricNameEn: string }>("/api/v1/notify/unsubscribe", { method: "POST", query: { token } }),

  similar: (id: string, limit = 4, signal?: AbortSignal) =>
    apiRequest<FabricSummary[]>(`/api/v1/fabrics/${encodeURIComponent(id)}/similar`, { query: { limit }, signal }),
};
