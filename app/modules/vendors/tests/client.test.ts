import { describe, expect, it } from "vitest";
import { browserUnsafeDependencies } from "~/modules/browser-safety";
import { collectionDayOptions, collectionDaysLabel } from "../client";

describe("client.ts", () => {
  it("serves the day names a Collection Point shows, Monday first", () => {
    expect(collectionDaysLabel("saturday")).toBe("Saturdays");
    expect(collectionDayOptions).toEqual([
      { value: "monday", label: "Monday" },
      { value: "tuesday", label: "Tuesday" },
      { value: "wednesday", label: "Wednesday" },
      { value: "thursday", label: "Thursday" },
      { value: "friday", label: "Friday" },
      { value: "saturday", label: "Saturday" },
      { value: "sunday", label: "Sunday" },
    ]);
  });

  it("loads no Node built-in, database driver or server-only file, so it is safe in the browser", async () => {
    expect(await browserUnsafeDependencies("app/modules/vendors/client.ts")).toEqual([]);
  });
});
