import { describe, expect, it } from "vitest";
import { customerDeliveryAddressLine, deliveryAddressLine, towns } from "../client";
import {
  deliveryAddressSchema,
  deliveryAddressStatus,
  findDeliveryAddress,
  setDeliveryAddress,
  signUpCustomer,
  type DeliveryAddress,
} from "../index";
import { deliveryAddresses } from "~/db/schema";
import { freshDatabase } from "~/db/fresh-database";

const home: DeliveryAddress = {
  street: "12 Main Street",
  suburb: "Howick West",
  town: "Howick",
  postalCode: "3290",
};

async function customer(database: Awaited<ReturnType<typeof freshDatabase>>, email: string) {
  const result = await signUpCustomer(database, { email, password: "a-good-password" });
  if (!result.ok) throw new Error("sign-up failed");
  return result.account.id;
}

describe("a Customer's Delivery Address", () => {
  it("is missing until they set it, then is in their Town", async () => {
    const database = await freshDatabase();
    const thandi = await customer(database, "thandi@example.test");

    expect(await findDeliveryAddress(database, thandi)).toBeNull();

    await setDeliveryAddress(database, thandi, home);
    expect(await findDeliveryAddress(database, thandi)).toEqual({ ...home, city: "Howick" });
  });

  it("is one per Customer: setting it again changes it", async () => {
    const database = await freshDatabase();
    const thandi = await customer(database, "thandi@example.test");
    const moved: DeliveryAddress = {
      street: "4 Old Main Road",
      suburb: "Lions River",
      town: "Dargle",
      postalCode: "3265",
    };

    await setDeliveryAddress(database, thandi, home);
    await setDeliveryAddress(database, thandi, moved);

    expect(await findDeliveryAddress(database, thandi)).toEqual({ ...moved, city: "Dargle" });
  });

  it("belongs to that Customer only", async () => {
    const database = await freshDatabase();
    const thandi = await customer(database, "thandi@example.test");
    const sipho = await customer(database, "sipho@example.test");

    await setDeliveryAddress(database, thandi, home);

    expect(await findDeliveryAddress(database, sipho)).toBeNull();
  });

  it("has no Town when saved before Towns, until the Customer picks one", async () => {
    const database = await freshDatabase();
    const thandi = await customer(database, "thandi@example.test");
    await database
      .insert(deliveryAddresses)
      .values({
        accountId: thandi,
        street: "12 Main Street",
        suburb: "Howick West",
        city: "Howick, KZN",
        postalCode: "3290",
      })
      .run();

    expect(await findDeliveryAddress(database, thandi)).toEqual({
      street: "12 Main Street",
      suburb: "Howick West",
      town: null,
      city: "Howick, KZN",
      postalCode: "3290",
    });

    await setDeliveryAddress(database, thandi, home);
    expect(await findDeliveryAddress(database, thandi)).toEqual({ ...home, city: "Howick" });
  });
});

describe("the Towns", () => {
  it("are the eleven the Marketplace serves, in the glossary's order", () => {
    expect(towns).toEqual([
      "Howick",
      "Hilton",
      "Merrivale",
      "Nottingham Road",
      "Mooi River",
      "Balgowan",
      "Lidgetton",
      "Curry's Post",
      "Rosetta",
      "Dargle",
      "Pietermaritzburg",
    ]);
  });
});

describe("deliveryAddressSchema", () => {
  it("trims each line", () => {
    expect(
      deliveryAddressSchema.parse({
        street: " 12 Main Street ",
        suburb: " Howick West",
        town: "Howick",
        postalCode: " 3290 ",
      }),
    ).toEqual(home);
  });

  it("asks for every line and a Town", () => {
    const result = deliveryAddressSchema.safeParse({
      street: " ",
      suburb: "",
      town: "",
      postalCode: "",
    });
    expect(result.success).toBe(false);
    expect(result.error?.issues.map((issue) => [issue.path[0], issue.message])).toEqual([
      ["street", "Enter the street address."],
      ["suburb", "Enter the suburb."],
      ["town", "Choose your Town."],
      ["postalCode", "Enter the 4-digit postal code."],
    ]);
  });

  it("takes every Town the Marketplace serves", () => {
    for (const town of towns) {
      expect(deliveryAddressSchema.safeParse({ ...home, town }).data?.town).toBe(town);
    }
  });

  it("refuses a Town the Marketplace doesn't serve, or none", () => {
    for (const town of ["Cape Town", "howick", " Howick", "Durban", undefined]) {
      const result = deliveryAddressSchema.safeParse({ ...home, town });
      expect(result.error?.issues).toMatchObject([
        { path: ["town"], message: "Choose your Town." },
      ]);
    }
  });

  it("asks no longer for a city, and drops one if sent", () => {
    expect(deliveryAddressSchema.parse({ ...home, city: "Cape Town" })).toEqual(home);
  });

  it("takes a postal code of exactly 4 digits", () => {
    for (const postalCode of ["800", "80011", "80O1"]) {
      expect(deliveryAddressSchema.safeParse({ ...home, postalCode }).success).toBe(false);
    }
    expect(deliveryAddressSchema.safeParse({ ...home, postalCode: "0002" }).success).toBe(true);
  });

  it("caps each line's length", () => {
    const long = "x".repeat(121);
    for (const field of ["street", "suburb"] as const) {
      const result = deliveryAddressSchema.safeParse({ ...home, [field]: long });
      expect(result.error?.issues[0]?.message).toBe("Keep it to 120 characters.");
    }
    expect(deliveryAddressSchema.safeParse({ ...home, street: "x".repeat(120) }).success).toBe(
      true,
    );
  });
});

describe("a Delivery Address on one line", () => {
  it("names the street, suburb, Town and postal code, in that order", () => {
    expect(deliveryAddressLine({ ...home, city: "Howick" })).toBe(
      "12 Main Street, Howick West, Howick, 3290",
    );
  });

  it("shows the city where the Town would go, for an address saved before Towns", () => {
    expect(deliveryAddressLine({ ...home, town: null, city: "Howick, KZN" })).toBe(
      "12 Main Street, Howick West, Howick, KZN, 3290",
    );
  });

  it("shows the Town, not the city, once there is one", () => {
    expect(deliveryAddressLine({ ...home, town: "Hilton", city: "Old Hilton" })).toContain(
      ", Hilton, ",
    );
  });
});

describe("a Delivery Address on one line, as its Customer sees it", () => {
  it("names the street, suburb, Town and postal code, in that order", () => {
    expect(customerDeliveryAddressLine({ ...home, city: "Howick" })).toBe(
      "12 Main Street, Howick West, Howick, 3290",
    );
  });

  it("never shows the free-text city, even for an address saved before Towns", () => {
    expect(customerDeliveryAddressLine({ ...home, town: null, city: "Howick, KZN" })).toBe(
      "12 Main Street, Howick West, 3290",
    );
    expect(customerDeliveryAddressLine({ ...home, town: "Hilton", city: "Old Hilton" })).toBe(
      "12 Main Street, Howick West, Hilton, 3290",
    );
  });
});

describe("a Delivery Address's status", () => {
  it("is missing when the Customer has none", () => {
    expect(deliveryAddressStatus(null)).toBe("missing");
  });

  it("needs a Town when saved before Towns", () => {
    expect(deliveryAddressStatus({ ...home, town: null, city: "Howick, KZN" })).toBe("needs-town");
  });

  it("is ready once it is in a Town", () => {
    expect(deliveryAddressStatus({ ...home, city: "Howick" })).toBe("ready");
  });
});
