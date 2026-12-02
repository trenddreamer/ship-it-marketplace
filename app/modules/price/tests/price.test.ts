import { describe, expect, it } from "vitest";
import { formatPrice, priceSchema } from "../index";

// DESIGN.md §8's format. en-ZA groups thousands with a non-breaking space
// (U+00A0), so the expected strings spell it out.
const nbsp = "\u00a0";

describe("formatPrice", () => {
  it.each([
    [4500, "R45"],
    [4550, "R45.50"],
    [4505, "R45.05"],
    [0, "R0"],
    [5, "R0.05"],
    [4999, "R49.99"],
    [150000, `R1${nbsp}500`],
    [150050, `R1${nbsp}500.50`],
    [123456789, `R1${nbsp}234${nbsp}567.89`],
  ])("formats %i cents as %s", (cents, shown) => {
    expect(formatPrice(cents)).toBe(shown);
  });

  it.each([-1, 1.5, Number.NaN])("rejects %s, which isn't a Price", (cents) => {
    expect(() => formatPrice(cents)).toThrow();
  });
});

describe("priceSchema", () => {
  it("accepts whole, non-negative cents", () => {
    expect(priceSchema.safeParse(15000).success).toBe(true);
  });

  it.each([-100, 99.5, "15000"])("rejects %s", (value) => {
    expect(priceSchema.safeParse(value).success).toBe(false);
  });
});
