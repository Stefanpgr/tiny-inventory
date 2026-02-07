import { useState, useEffect } from "react";
import { useMutation } from "@tanstack/react-query";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { productsApi, ApiError } from "@/lib/api";
import { CATEGORIES, type Product, type CreateProduct } from "@/types";
import { toast } from "sonner";
import { Loader2 } from "lucide-react";

interface ProductFormProps {
  open: boolean;
  onClose: () => void;
  storeId: number;
  product?: Product | null;
  onSuccess: () => void;
}

export function ProductForm({ open, onClose, storeId, product, onSuccess }: ProductFormProps) {
  const isEditing = !!product;

  const [formData, setFormData] = useState<CreateProduct>({
    name: "",
    category: "Electronics",
    price: 0,
    quantity: 0,
  });

  const [errors, setErrors] = useState<Record<string, string>>({});

  // Reset form when dialog opens / product changes
  useEffect(() => {
    if (product) {
      setFormData({
        name: product.name,
        category: product.category,
        price: product.price,
        quantity: product.quantity,
      });
    } else {
      setFormData({ name: "", category: "Electronics", price: 0, quantity: 0 });
    }
    setErrors({});
  }, [product, open]);

  const createMutation = useMutation({
    mutationFn: (data: CreateProduct) => productsApi.create(storeId, data),
    onSuccess: () => {
      onSuccess();
      toast.success("Product created");
      onClose();
    },
    onError: (err: Error) => {
      if (err instanceof ApiError && err.data.details) {
        const fieldErrors: Record<string, string> = {};
        for (const d of err.data.details) {
          fieldErrors[d.field] = d.message;
        }
        setErrors(fieldErrors);
      }
      toast.error(err.message);
    },
  });

  const updateMutation = useMutation({
    mutationFn: (data: Partial<CreateProduct>) => productsApi.update(product!.id, data),
    onSuccess: () => {
      onSuccess();
      toast.success("Product updated");
      onClose();
    },
    onError: (err: Error) => {
      if (err instanceof ApiError && err.data.details) {
        const fieldErrors: Record<string, string> = {};
        for (const d of err.data.details) {
          fieldErrors[d.field] = d.message;
        }
        setErrors(fieldErrors);
      }
      toast.error(err.message);
    },
  });

  const isPending = createMutation.isPending || updateMutation.isPending;


  const validate = (): boolean => {
    const newErrors: Record<string, string> = {};
    if (!formData.name.trim()) newErrors.name = "Product name is required";
    if (formData.price <= 0) newErrors.price = "Price must be greater than 0";
    if (formData.quantity < 0) newErrors.quantity = "Quantity cannot be negative";
    if (!Number.isInteger(formData.quantity))
      newErrors.quantity = "Quantity must be a whole number";
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;

    if (isEditing) {
      updateMutation.mutate(formData);
    } else {
      createMutation.mutate(formData);
    }
  };

  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle>{isEditing ? "Edit Product" : "Add Product"}</DialogTitle>
          <DialogDescription>
            {isEditing
              ? "Update the product details below."
              : "Fill in the details for the new product."}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="name">Name</Label>
            <Input
              id="name"
              value={formData.name}
              onChange={(e) => setFormData((d) => ({ ...d, name: e.target.value }))}
              placeholder="Product name"
            />
            {errors.name && <p className="text-sm text-destructive">{errors.name}</p>}
          </div>

          <div className="space-y-2">
            <Label htmlFor="category">Category</Label>
            <Select
              id="category"
              value={formData.category}
              onChange={(e) =>
                setFormData((d) => ({
                  ...d,
                  category: e.target.value as CreateProduct["category"],
                }))
              }
            >
              {CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </Select>
          </div>

          <div className="space-y-2">
            <Label htmlFor="price">Price ($)</Label>
            <Input
              id="price"
              type="number"
              step="0.01"
              min="0.01"
              value={formData.price || ""}
              onChange={(e) => setFormData((d) => ({ ...d, price: parseFloat(e.target.value) || 0 }))}
              placeholder="0.00"
            />
            {errors.price && <p className="text-sm text-destructive">{errors.price}</p>}
          </div>

          <div className="space-y-2">
            <Label htmlFor="quantity">Quantity</Label>
            <Input
              id="quantity"
              type="number"
              step="1"
              min="0"
              value={formData.quantity}
              onChange={(e) =>
                setFormData((d) => ({ ...d, quantity: parseInt(e.target.value, 10) || 0 }))
              }
              placeholder="0"
            />
            {errors.quantity && <p className="text-sm text-destructive">{errors.quantity}</p>}
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose} disabled={isPending}>
              Cancel
            </Button>
            <Button type="submit" disabled={isPending}>
              {isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              {isEditing ? "Save Changes" : "Create Product"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
