import { describe, expect, it } from "vitest";
import { markHandedOverSchema } from "../index";

describe("the mark-handed-over form", () => {
  it("reads the Delivery's id from the form", () => {
    expect(markHandedOverSchema.parse({ deliveryId: "12" })).toEqual({ deliveryId: 12 });
  });

  it.each([
    {},
    { deliveryId: "" },
    { deliveryId: "0" },
    { deliveryId: "1.5" },
    { deliveryId: "x" },
  ])("refuses %j", (form) => {
    expect(markHandedOverSchema.safeParse(form).success).toBe(false);
  });
});
