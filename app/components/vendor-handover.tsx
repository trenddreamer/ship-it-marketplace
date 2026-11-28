import { Form } from "react-router";
import type { CollectionDay } from "~/db/schema";
import { FormError, TextField } from "~/components/text-field";
import { collectionDayLabel, collectionDayOptions } from "~/modules/vendors/client";

interface ShownCollectionPoint {
  id: number;
  name: string;
  place: string;
  day: CollectionDay;
}

/** What the Vendor page's action says back after a change to how it hands over. */
export interface HandoverFeedback {
  /** Why the change was refused. */
  handoverError?: string;
  /** The new Collection Point's field errors, by field name. */
  fieldErrors?: Partial<Record<"name" | "place" | "day", string[]>>;
}

/**
 * The Vendor page's "How you hand over" section: whether the Vendor delivers,
 * with a button to switch it; its Collection Points, each with a Remove
 * button; and a form to add one. Every form posts an `intent` to the page's
 * action.
 */
export function VendorHandover({
  delivers,
  collectionPoints,
  feedback,
}: {
  delivers: boolean;
  collectionPoints: ShownCollectionPoint[];
  feedback?: HandoverFeedback;
}) {
  return (
    <section aria-labelledby="handover-heading" className="mt-8">
      <h2 id="handover-heading" className="text-xl font-semibold">
        How you hand over
      </h2>
      <p className="mt-1 text-sm text-muted">
        Deliver to Customers' doors, let them collect at a Collection Point, or both.
      </p>
      <div className="mt-4">
        <FormError message={feedback?.handoverError} />
      </div>

      <Form method="post" className="mt-4 flex items-center justify-between gap-4">
        <p>{delivers ? "You deliver to Customers' doors." : "You don't deliver."}</p>
        <input type="hidden" name="intent" value="set-delivers" />
        <input type="hidden" name="delivers" value={delivers ? "no" : "yes"} />
        <button
          type="submit"
          className="shrink-0 rounded border border-line-strong px-3 py-1 text-sm"
        >
          {delivers ? "Stop delivering" : "Start delivering"}
        </button>
      </Form>

      <h3 className="mt-6 font-medium">Collection Points</h3>
      {collectionPoints.length === 0 ? (
        <p className="mt-2 italic text-muted">No Collection Points yet</p>
      ) : (
        <ul className="mt-2 divide-y divide-line">
          {collectionPoints.map((point) => (
            <li key={point.id} className="flex justify-between gap-6 py-3">
              <div>
                <h4 className="font-medium">{point.name}</h4>
                <p className="text-sm text-muted">{point.place}</p>
                <p className="text-sm">{collectionDayLabel(point.day)}s</p>
              </div>
              <Form method="post" className="shrink-0">
                <input type="hidden" name="intent" value="remove-collection-point" />
                <input type="hidden" name="collectionPointId" value={point.id} />
                <button
                  type="submit"
                  aria-label={`Remove ${point.name}`}
                  className="rounded border border-line-strong px-3 py-1 text-sm"
                >
                  Remove
                </button>
              </Form>
            </li>
          ))}
        </ul>
      )}

      {/* Keyed on the list, so the form empties once a Collection Point is added. */}
      <Form
        key={collectionPoints.map((point) => point.id).join()}
        method="post"
        className="mt-4 space-y-4 rounded border border-line p-4"
      >
        <h3 className="font-medium">Add a Collection Point</h3>
        <input type="hidden" name="intent" value="add-collection-point" />
        <TextField label="Collection Point name" name="name" errors={feedback?.fieldErrors?.name} />
        <TextField label="Where Customers go" name="place" errors={feedback?.fieldErrors?.place} />
        <div>
          <label htmlFor="day" className="block font-medium">
            Day it's open for collection
          </label>
          <select
            id="day"
            name="day"
            className="mt-1 block w-full rounded border border-line-strong px-3 py-2"
          >
            {collectionDayOptions.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
          {feedback?.fieldErrors?.day && (
            <p className="mt-1 text-sm text-danger">{feedback.fieldErrors.day.join(" ")}</p>
          )}
        </div>
        <button type="submit" className="rounded bg-primary px-4 py-2 text-on-primary">
          Add Collection Point
        </button>
      </Form>
    </section>
  );
}
