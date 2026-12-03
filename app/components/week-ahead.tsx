interface ShownDay {
  date: string;
  /** The day as DESIGN.md writes it, e.g. "Thu 3 Dec". */
  label: string;
  isToday: boolean;
  products: { productId: number; productName: string; count: number }[];
}

/**
 * The Vendor's week ahead, for the Vendor page: the seven days from today, and
 * under each how many of each Product are due, so the Vendor knows what to make.
 */
export function WeekAhead({ days }: { days: ShownDay[] }) {
  return (
    <section aria-labelledby="week-ahead-heading" className="mt-8">
      <h2 id="week-ahead-heading" className="font-display text-2xl font-bold">
        The week ahead
      </h2>
      <p className="mt-1 text-sm text-muted">How many of each Product are due, day by day.</p>
      <ol className="mt-4 divide-y divide-line">
        {days.map((day) => (
          <li key={day.date} aria-labelledby={`week-ahead-${day.date}`} className="py-3">
            <h3
              id={`week-ahead-${day.date}`}
              className="flex items-center gap-2 font-display font-bold"
            >
              {day.label}
              {day.isToday && (
                <span className="inline-flex items-center gap-1.5 rounded-full bg-sunken px-2 py-0.5 font-sans text-xs font-semibold text-ink">
                  <span aria-hidden="true" className="size-[7px] rounded-full bg-current" />
                  Today
                </span>
              )}
            </h3>
            {day.products.length === 0 ? (
              <p className="mt-1 text-sm text-muted">Nothing due.</p>
            ) : (
              <ul className="mt-1">
                {day.products.map((product) => (
                  <li key={product.productId}>
                    {product.productName}:{" "}
                    <span className="font-display font-bold">{product.count}</span>
                  </li>
                ))}
              </ul>
            )}
          </li>
        ))}
      </ol>
    </section>
  );
}
