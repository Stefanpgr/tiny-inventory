import type {
  Store,
  StoreWithStats,
  StoreStats,
  Product,
  CreateStore,
  CreateProduct,
  ProductFilters,
  PaginatedProducts,
} from "@/types";

const API_BASE = import.meta.env.VITE_API_URL || "/api";


export class ApiError extends Error {
  constructor(
    public status: number,
    public data: {
      error: string;
      message: string;
      details?: Array<{ field: string; message: string }>;
    },
  ) {
    super(data.message);
    this.name = "ApiError";
  }
}


async function request<T>(path: string, options?: RequestInit): Promise<T> {
  const headers: Record<string, string> = { ...options?.headers as Record<string, string> };
  if (options?.body) {
    headers["Content-Type"] = "application/json";
  }

  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers,
  });

  if (!res.ok) {
    const data = await res.json().catch(() => ({
      error: "Unknown Error",
      message: "An unexpected error occurred",
    }));
    throw new ApiError(res.status, data);
  }

  if (res.status === 204) return undefined as T;
  return res.json();
}


export const storesApi = {
  list: () => request<StoreWithStats[]>("/stores"),
  get: (id: number) => request<Store>(`/stores/${id}`),
  create: (data: CreateStore) =>
    request<Store>("/stores", { method: "POST", body: JSON.stringify(data) }),
  update: (id: number, data: Partial<CreateStore>) =>
    request<Store>(`/stores/${id}`, { method: "PUT", body: JSON.stringify(data) }),
  delete: (id: number) => request<void>(`/stores/${id}`, { method: "DELETE" }),
  stats: (id: number) => request<StoreStats>(`/stores/${id}/stats`),
};


export const productsApi = {
  list: (params?: ProductFilters) => {
    const searchParams = new URLSearchParams();
    if (params) {
      for (const [key, value] of Object.entries(params)) {
        if (value !== undefined && value !== "") searchParams.set(key, String(value));
      }
    }
    const qs = searchParams.toString();
    return request<PaginatedProducts>(`/products${qs ? `?${qs}` : ""}`);
  },
  get: (id: number) => request<Product>(`/products/${id}`),
  create: (storeId: number, data: CreateProduct) =>
    request<Product>(`/stores/${storeId}/products`, {
      method: "POST",
      body: JSON.stringify(data),
    }),
  update: (id: number, data: Partial<CreateProduct>) =>
    request<Product>(`/products/${id}`, { method: "PUT", body: JSON.stringify(data) }),
  delete: (id: number) => request<void>(`/products/${id}`, { method: "DELETE" }),
};
