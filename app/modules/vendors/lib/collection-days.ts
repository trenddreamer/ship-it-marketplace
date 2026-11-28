import { collectionDays, type CollectionDay } from "~/db/schema";

const labels: Record<CollectionDay, string> = {
  monday: "Monday",
  tuesday: "Tuesday",
  wednesday: "Wednesday",
  thursday: "Thursday",
  friday: "Friday",
  saturday: "Saturday",
  sunday: "Sunday",
};

/** A Collection Point's day as people read it, e.g. "Saturday". */
export function collectionDayLabel(day: CollectionDay): string {
  return labels[day];
}

/** The days a Collection Point can be open, Monday first, for a form's options. */
export const collectionDayOptions = collectionDays.map((value) => ({
  value,
  label: labels[value],
}));
