import { useState } from "react";
import { useParams, Link } from "react-router-dom";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { storesApi, productsApi } from "@/lib/api";
import { ProductTable } from "@/components/product-table";
import { ProductFilters } from "@/components/product-filters";
import { ProductForm } from "@/components/product-form";
import { Pagination } from "@/components/pagination";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "sonner";
import {
  ArrowLeft,
  Plus,
  Package,
  DollarSign,
  AlertTriangle,
  BarChart3,
} from "lucide-react";
import type { ProductFilters as ProductFiltersType, Product } from "@/types";
import { formatCurrency } from "@/lib/utils";

export function StoreDetailPage() {
  const { id } = useParams<{ id: string }>();
  const storeId = parseInt(id!, 10);
  const queryClient = useQueryClient();

  // Filter / pagination state
  const [filters, setFilters] = useState<ProductFiltersType>({
    page: 1,
    pageSize: 10,
    storeId,
  });

  // Dialog state
  const [formOpen, setFormOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);

  const {
    data: store,
    isLoading: storeLoading,
    error: storeError,
  } = useQuery({
    queryKey: ["store", storeId],
    queryFn: () => storesApi.get(storeId),
  });

  const { data: stats, isLoading: statsLoading } = useQuery({
    queryKey: ["storeStats", storeId],
    queryFn: () => storesApi.stats(storeId),
  });

  const { data: productsData, isLoading: productsLoading } = useQuery({
    queryKey: ["products", filters],
    queryFn: () => productsApi.list(filters),
  });

  const invalidateAll = () => {
    queryClient.invalidateQueries({ queryKey: ["products"] });
    queryClient.invalidateQueries({ queryKey: ["storeStats", storeId] });
    queryClient.invalidateQueries({ queryKey: ["stores"] });
  };

  const deleteMutation = useMutation({
    mutationFn: (productId: number) => productsApi.delete(productId),
    onSuccess: () => {
      invalidateAll();
      toast.success("Product deleted");
    },
    onError: (err) => toast.error(err.message),
  });

  const openCreateForm = () => {
    setEditingProduct(null);
    setFormOpen(true);
  };

  const openEditForm = (product: Product) => {
    setEditingProduct(product);
    setFormOpen(true);
  };

  const handleFilterChange = (newFilters: Partial<ProductFiltersType>) => {
    setFilters((prev) => ({ ...prev, ...newFilters, page: 1 }));
  };

  const handlePageChange = (page: number) => {
    setFilters((prev) => ({ ...prev, page }));
  };


  if (storeLoading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-8 w-48" />
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-28 rounded-lg" />
          ))}
        </div>
        <Skeleton className="h-64 rounded-lg" />
      </div>
    );
  }


  if (storeError) {
    return (
      <div className="flex flex-col items-center justify-center py-16 text-center">
        <AlertTriangle className="h-12 w-12 text-destructive mb-4" />
        <h3 className="text-lg font-semibold">Failed to load store</h3>
        <p className="text-muted-foreground mt-1">{storeError.message}</p>
        <Link to="/" className="mt-4">
          <Button variant="outline">
            <ArrowLeft className="mr-2 h-4 w-4" /> Back to stores
          </Button>
        </Link>
      </div>
    );
  }

  if (!store) return null;

  return (
    <div className="space-y-8">

      <div>
        <Link
          to="/"
          className="inline-flex items-center text-sm text-muted-foreground hover:text-foreground mb-4"
        >
          <ArrowLeft className="mr-1 h-4 w-4" /> Back to stores
        </Link>
        <div className="flex items-start justify-between">
          <div>
            <h2 className="text-3xl font-bold tracking-tight">{store.name}</h2>
            <p className="text-muted-foreground mt-1">{store.address}</p>
          </div>
          <Button onClick={openCreateForm}>
            <Plus className="mr-2 h-4 w-4" /> Add Product
          </Button>
        </div>
      </div>


      {statsLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-28 rounded-lg" />
          ))}
        </div>
      ) : stats ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total Products</CardTitle>
              <Package className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats.totalProducts}</div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Inventory Value</CardTitle>
              <DollarSign className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">
                {formatCurrency(stats.totalInventoryValue)}
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Avg. Price</CardTitle>
              <BarChart3 className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{formatCurrency(stats.averagePrice)}</div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Low Stock Alerts</CardTitle>
              <AlertTriangle className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats.lowStockProducts.length}</div>
              {stats.lowStockProducts.length > 0 && (
                <div className="flex flex-wrap gap-1 mt-2">
                  {stats.lowStockProducts.map((p) => (
                    <Badge key={p.id} variant="warning" className="text-xs">
                      {p.name} ({p.quantity})
                    </Badge>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      ) : null}


      {stats && stats.categoryBreakdown.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Inventory by Category</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex flex-wrap gap-3">
              {stats.categoryBreakdown.map((cat) => (
                <div
                  key={cat.category}
                  className="flex items-center gap-2 rounded-lg border px-3 py-2"
                >
                  <span className="font-medium text-sm">{cat.category}</span>
                  <Badge variant="secondary">{cat.count} items</Badge>
                  <span className="text-sm text-muted-foreground">
                    {formatCurrency(cat.totalValue)}
                  </span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}


      <ProductFilters filters={filters} onChange={handleFilterChange} />


      {productsLoading ? (
        <Skeleton className="h-64 rounded-lg" />
      ) : productsData ? (
        <>
          {productsData.items.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-16 text-center border rounded-lg">
              <Package className="h-10 w-10 text-muted-foreground mb-3" />
              <p className="text-muted-foreground">No products match the current filters.</p>
            </div>
          ) : (
            <>
              <ProductTable
                products={productsData.items}
                onEdit={openEditForm}
                onDelete={(id) => deleteMutation.mutate(id)}
                isDeleting={deleteMutation.isPending}
              />
              <Pagination
                page={productsData.pagination.page}
                totalPages={productsData.pagination.totalPages}
                total={productsData.pagination.total}
                onPageChange={handlePageChange}
              />
            </>
          )}
        </>
      ) : null}


      <ProductForm
        open={formOpen}
        onClose={() => {
          setFormOpen(false);
          setEditingProduct(null);
        }}
        storeId={storeId}
        product={editingProduct}
        onSuccess={invalidateAll}
      />
    </div>
  );
}
