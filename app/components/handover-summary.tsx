import type { CollectionPoint } from "~/modules/vendors";
import { collectionDaysLabel } from "~/modules/vendors/client";

/**
 * How a Vendor hands over Deliveries, for its card on the home page: a short
 * line ("Delivers", "Collect at 2 Collection Points", or both), then each
 * Collection Point's name, place and day.
 */
export function HandoverSummary({
  vendorName,
  delivers,
  collectionPoints,
}: {
  vendorName: string;
  delivers: boolean;
  collectionPoints: CollectionPoint[];
}) {
  const count = collectionPoints.length;
  const ways = [
    delivers && "Delivers",
    count > 0 && `Collect at ${count} Collection Point${count === 1 ? "" : "s"}`,
  ].filter(Boolean);
  return (
    <div className="mt-3 text-sm">
      <p className="font-medium">{ways.join(" · ")}</p>
      {count > 0 && (
        <ul aria-label={`Collection Points of ${vendorName}`} className="mt-1 text-muted">
          {collectionPoints.map((point) => (
            <li key={point.id}>
              {point.name}, {point.place}: {collectionDaysLabel(point.day)}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
