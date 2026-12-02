import { z } from "zod";

/** A Price: whole cents of a rand, never negative. */
export const priceSchema = z.number().int().nonnegative();

// en-ZA groups thousands with a non-breaking space (U+00A0), which DESIGN.md
// §8 keeps. Its decimal comma it doesn't, so the cents are added by hand.
const wholeRands = new Intl.NumberFormat("en-ZA", { maximumFractionDigits: 0 });

/**
 * Formats a Price as DESIGN.md §8 says: "R" with no space, no decimals when
 * whole, a point before the cents otherwise. E.g. 4500 → "R45",
 * 150050 → "R1 500.50". Throws on anything that isn't a Price.
 */
export function formatPrice(cents: number): string {
  const price = priceSchema.parse(cents);
  const rands = wholeRands.format(Math.floor(price / 100));
  const rest = price % 100;
  return rest === 0 ? `R${rands}` : `R${rands}.${String(rest).padStart(2, "0")}`;
}
