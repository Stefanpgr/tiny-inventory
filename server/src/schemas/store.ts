import { z } from "zod";

export const createStoreSchema = z.object({
  name: z.string().min(1, "Store name is required").max(200),
  address: z.string().min(1, "Address is required").max(500),
});

export const updateStoreSchema = z.object({
  name: z.string().min(1, "Store name is required").max(200).optional(),
  address: z.string().min(1, "Address is required").max(500).optional(),
});
