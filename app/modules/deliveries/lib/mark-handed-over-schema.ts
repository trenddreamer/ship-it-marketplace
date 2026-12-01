import { z } from "zod";

/** The "Mark handed over" form on the Vendor page: which Delivery to mark handed over. */
export const markHandedOverSchema = z.object({
  deliveryId: z.coerce.number().int().positive(),
});
