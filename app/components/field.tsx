import type { ReactNode } from "react";

/** What a field's control takes so its label and its errors belong to it. */
export interface FieldControlProps {
  id: string;
  name: string;
  required: true;
  "aria-invalid": true | undefined;
  "aria-describedby": string | undefined;
  className: string;
}

interface FieldProps {
  label: string;
  name: string;
  /**
   * The control's id, which its label and errors point at. Defaults to
   * `name`; give one when the same field repeats on a page, e.g. once per
   * Subscription.
   */
  id?: string;
  /**
   * Sets the label and a small control on one line, inside a row of other
   * controls, e.g. "Switch to [Every two weeks] (Switch schedule)". The
   * default stacks the label above a full-width control.
   */
  inline?: boolean;
  /** The field's errors from the action, shown under it. */
  errors?: string[];
  /** Draws the control (an input, textarea or select) from the props it needs. */
  children: (control: FieldControlProps) => ReactNode;
}

/**
 * A labelled, required form field with its errors, shared by the app's
 * fields: the label above, the control, and the errors under it, tied to the
 * control for screen readers. The errors are an alert, so a screen reader
 * announces them even when the form posts through a fetcher and focus stays
 * on its button.
 */
export function Field({ label, name, id = name, inline, errors, children }: FieldProps) {
  const errorId = `${id}-errors`;
  const invalid = Boolean(errors?.length);
  return (
    <div>
      <label htmlFor={id} className={inline ? undefined : "block font-medium"}>
        {label}
      </label>
      {inline ? " " : null}
      {children({
        id,
        name,
        required: true,
        "aria-invalid": invalid ? true : undefined,
        "aria-describedby": invalid ? errorId : undefined,
        className: inline
          ? "rounded border border-line-strong px-2 py-1"
          : "mt-1 block w-full rounded border border-line-strong px-3 py-2",
      })}
      {invalid ? (
        <p id={errorId} role="alert" className="mt-1 text-sm text-danger">
          {errors?.join(" ")}
        </p>
      ) : null}
    </div>
  );
}
