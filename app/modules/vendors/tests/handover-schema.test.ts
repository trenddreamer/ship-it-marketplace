import { describe, expect, it } from "vitest";
import { z } from "zod";
import { handoverChangeSchema, handoverIntents } from "../index";

function errors(input: Record<string, string>): Record<string, string[] | undefined> {
  const parsed = handoverChangeSchema.safeParse(input);
  return parsed.success ? {} : z.flattenError(parsed.error).fieldErrors;
}

describe("handoverChangeSchema", () => {
  it("parses a new Collection Point, trimming its name and place", () => {
    expect(
      handoverChangeSchema.parse({
        intent: "add-collection-point",
        name: "  Howick farm gate ",
        place: " 12 Main Road ",
        day: "saturday",
      }),
    ).toEqual({
      intent: "add-collection-point",
      name: "Howick farm gate",
      place: "12 Main Road",
      day: "saturday",
    });
  });

  it("needs a name of up to 60 characters", () => {
    const base = { intent: "add-collection-point", place: "Howick", day: "monday" };
    expect(errors({ ...base, name: "  " }).name).toEqual(["Give the Collection Point a name."]);
    expect(errors({ ...base, name: "a".repeat(61) }).name).toEqual([
      "Keep the name to 60 characters.",
    ]);
    expect(errors({ ...base, name: "a".repeat(60) })).toEqual({});
  });

  it("needs a place of up to 120 characters", () => {
    const base = { intent: "add-collection-point", name: "Gate", day: "monday" };
    expect(errors({ ...base, place: "" }).place).toEqual(["Say where Customers go to collect."]);
    expect(errors({ ...base, place: "a".repeat(121) }).place).toEqual([
      "Keep the place to 120 characters.",
    ]);
    expect(errors({ ...base, place: "a".repeat(120) })).toEqual({});
  });

  it("needs a day of the week, Monday to Sunday", () => {
    const base = { intent: "add-collection-point", name: "Gate", place: "Howick" };
    expect(errors({ ...base, day: "someday" }).day).toEqual([
      "Pick the day it's open for collection.",
    ]);
    expect(errors({ ...base, day: "sunday" })).toEqual({});
  });

  it("parses removing a Collection Point by its id", () => {
    expect(
      handoverChangeSchema.parse({ intent: "remove-collection-point", collectionPointId: "7" }),
    ).toEqual({ intent: "remove-collection-point", collectionPointId: 7 });
    expect(
      handoverChangeSchema.safeParse({ intent: "remove-collection-point", collectionPointId: "0" })
        .success,
    ).toBe(false);
  });

  it("parses delivers yes or no", () => {
    expect(handoverChangeSchema.parse({ intent: "set-delivers", delivers: "yes" })).toEqual({
      intent: "set-delivers",
      delivers: true,
    });
    expect(handoverChangeSchema.parse({ intent: "set-delivers", delivers: "no" })).toEqual({
      intent: "set-delivers",
      delivers: false,
    });
    expect(
      handoverChangeSchema.safeParse({ intent: "set-delivers", delivers: "maybe" }).success,
    ).toBe(false);
  });

  it("names the intents it takes", () => {
    expect(handoverIntents).toEqual([
      "add-collection-point",
      "remove-collection-point",
      "set-delivers",
    ]);
  });
});
