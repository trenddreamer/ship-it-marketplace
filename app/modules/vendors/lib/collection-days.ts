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

/** The day a Collection Point is open, every week, as people read it, e.g. "Saturdays". */
export function collectionDaysLabel(day: CollectionDay): string {
  return `${labels[day]}s`;
}

/** The days a Collection Point can be open, Monday first, for a form's options. */
export const collectionDayOptions = collectionDays.map((value) => ({
  value,
  label: labels[value],
}));
