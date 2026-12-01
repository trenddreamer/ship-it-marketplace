/**
 * A Price as DESIGN.md §3 sets it: Bricolage Grotesque at 700. Every page
 * that shows a Price uses this, so its type changes in one place.
 */
export function Price({ children }: { children: string }) {
  return <span className="font-display font-bold">{children}</span>;
}
