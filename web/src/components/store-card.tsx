import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { MapPin, Package, DollarSign } from "lucide-react";
import type { StoreWithStats } from "@/types";
import { formatCurrency } from "@/lib/utils";

interface StoreCardProps {
  store: StoreWithStats;
}

export function StoreCard({ store }: StoreCardProps) {
  return (
    <Card className="h-full transition-shadow group-hover:shadow-md">
      <CardHeader>
        <CardTitle className="text-xl">{store.name}</CardTitle>
        <CardDescription className="flex items-center gap-1">
          <MapPin className="h-3.5 w-3.5 shrink-0" />
          {store.address}
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-1.5">
            <Package className="h-4 w-4 text-muted-foreground" />
            <span className="text-sm font-medium">{store.productCount}</span>
            <span className="text-sm text-muted-foreground">products</span>
          </div>
          <div className="flex items-center gap-1.5">
            <DollarSign className="h-4 w-4 text-muted-foreground" />
            <span className="text-sm font-medium">
              {formatCurrency(store.totalInventoryValue)}
            </span>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
