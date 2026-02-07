import { z } from "zod";
import { CATEGORIES } from "../db/schema.js";

export const createProductSchema = z.object({
  name: z.string().min(1, "Product name is required").max(200),
  category: z.enum(CATEGORIES, {
    errorMap: () => ({ message: `Category must be one of: ${CATEGORIES.join(", ")}` }),
  }),
  price: z.number().positive("Price must be greater than 0"),
  quantity: z.number().int().min(0, "Quantity cannot be negative"),
});

export const updateProductSchema = z.object({
  name: z.string().min(1).max(200).optional(),
  category: z.enum(CATEGORIES).optional(),
  price: z.number().positive("Price must be greater than 0").optional(),
  quantity: z.number().int().min(0, "Quantity cannot be negative").optional(),
});

export const productFilterSchema = z.object({
  page: z.coerce.number().int().positive().default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
  category: z.enum(CATEGORIES).optional(),
  minPrice: z.coerce.number().min(0).optional(),
  maxPrice: z.coerce.number().min(0).optional(),
  minStock: z.coerce.number().int().min(0).optional(),
  search: z.string().optional(),
  storeId: z.coerce.number().int().positive().optional(),
});
