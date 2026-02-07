import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { storesApi } from "@/lib/api";
import { StoreCard } from "@/components/store-card";
import { Skeleton } from "@/components/ui/skeleton";
import { AlertCircle, Store } from "lucide-react";

export function StoresPage() {
  const {
    data: stores,
    isLoading,
    error,
  } = useQuery({
    queryKey: ["stores"],
    queryFn: storesApi.list,
  });

  return (
    <div>
      <div className="mb-8">
        <h2 className="text-3xl font-bold tracking-tight">Stores</h2>
        <p className="text-muted-foreground mt-1">
          Manage your stores and their product inventories.
        </p>
      </div>

      {isLoading && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {Array.from({ length: 3 }).map((_, i) => (
            <Skeleton key={i} className="h-52 rounded-lg" />
          ))}
        </div>
      )}

      {error && (
        <div className="flex flex-col items-center justify-center py-16 text-center">
          <AlertCircle className="h-12 w-12 text-destructive mb-4" />
          <h3 className="text-lg font-semibold">Failed to load stores</h3>
          <p className="text-muted-foreground mt-1">{error.message}</p>
        </div>
      )}

      {stores && stores.length === 0 && (
        <div className="flex flex-col items-center justify-center py-16 text-center">
          <Store className="h-12 w-12 text-muted-foreground mb-4" />
          <h3 className="text-lg font-semibold">No stores yet</h3>
          <p className="text-muted-foreground mt-1">Get started by adding your first store.</p>
        </div>
      )}

      {stores && stores.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {stores.map((store) => (
            <Link key={store.id} to={`/stores/${store.id}`} className="block group">
              <StoreCard store={store} />
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
