import { describe, expect, it } from "vitest";
import { browserUnsafeDependencies } from "~/modules/browser-safety";
import { deliveryAddressLine, towns } from "../client";

describe("client.ts", () => {
  it("serves the one-line Delivery Address components show", () => {
    const address = {
      street: "1 Main St",
      suburb: "Howick West",
      town: "Howick" as const,
      city: "Howick",
      postalCode: "3290",
    };
    expect(deliveryAddressLine(address)).toBe("1 Main St, Howick West, Howick, 3290");
  });

  it("serves the Towns, for the Delivery Address form", () => {
    expect(towns).toHaveLength(11);
    expect(towns).toContain("Curry's Post");
  });

  it("loads no Node built-in, database driver or server-only file, so it is safe in the browser", async () => {
    expect(await browserUnsafeDependencies("app/modules/accounts/client.ts")).toEqual([]);
  });
});
