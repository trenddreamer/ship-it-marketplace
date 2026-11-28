import { z } from "zod";
import { collectionDays } from "~/db/schema";

/**
 * A change a Vendor makes to how it hands over Deliveries, as its forms post
 * it: the `intent` says which.
 *
 * - `add-collection-point`: a name (up to 60 characters), a place (where to
 *   go, up to 120) and a day of the week (`monday` to `sunday`).
 * - `remove-collection-point`: the Collection Point's id.
 * - `set-delivers`: `delivers` is `"yes"` or `"no"`.
 */
export const handoverChangeSchema = z.discriminatedUnion("intent", [
  z.object({
    intent: z.literal("add-collection-point"),
    name: z
      .string()
      .trim()
      .min(1, "Give the Collection Point a name.")
      .max(60, "Keep the name to 60 characters."),
    place: z
      .string()
      .trim()
      .min(1, "Say where Customers go to collect.")
      .max(120, "Keep the place to 120 characters."),
    day: z.enum(collectionDays, { error: "Pick the day it's open for collection." }),
  }),
  z.object({
    intent: z.literal("remove-collection-point"),
    collectionPointId: z.coerce.number().int().positive(),
  }),
  z.object({
    intent: z.literal("set-delivers"),
    delivers: z.enum(["yes", "no"]).transform((answer) => answer === "yes"),
  }),
]);

/** A parsed change to how a Vendor hands over Deliveries. */
export type HandoverChange = z.infer<typeof handoverChangeSchema>;

/** The intents `handoverChangeSchema` takes, so a route can tell its forms apart. */
export const handoverIntents: readonly string[] = handoverChangeSchema.options.map(
  (option) => option.shape.intent.value,
);
