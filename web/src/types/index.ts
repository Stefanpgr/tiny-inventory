export const CATEGORIES = ['Electronics', 'Clothing', 'Food', 'Home', 'Sports', 'Books', 'Toys', 'Health'] as const

export type Category = (typeof CATEGORIES)[number]

export interface Store {
  id: number
  name: string
  address: string
  createdAt: string
}

export interface StoreWithStats extends Store {
  productCount: number
  totalInventoryValue: number
}

export interface CreateStore {
  name: string
  address: string
}

export interface StoreStats {
  storeId: number
  storeName: string
  totalProducts: number
  totalInventoryValue: number
  averagePrice: number
  categoryBreakdown: Array<{
    category: string
    count: number
    totalValue: number
  }>
  lowStockProducts: Array<{
    id: number
    name: string
    quantity: number
    price: number
  }>
}

export interface Product {
  id: number
  storeId: number
  name: string
  category: Category
  price: number
  quantity: number
  createdAt: string
  storeName: string | null
}

export interface CreateProduct {
  name: string
  category: Category
  price: number
  quantity: number
}

export interface ProductFilters {
  page?: number
  pageSize?: number
  category?: Category | ''
  minPrice?: number
  maxPrice?: number
  minStock?: number
  search?: string
  storeId?: number
}

export interface PaginatedProducts {
  items: Product[]
  pagination: {
    page: number
    pageSize: number
    total: number
    totalPages: number
  }
}
