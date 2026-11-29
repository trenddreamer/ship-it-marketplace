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
  /** The field's errors from the action, shown under it. */
  errors?: string[];
  /** Draws the control (an input, textarea or select) from the props it needs. */
  children: (control: FieldControlProps) => ReactNode;
}

/**
 * A labelled, required form field with its errors, shared by the app's
 * fields: the label above, the control, and the errors under it, tied to the
 * control for screen readers.
 */
export function Field({ label, name, errors, children }: FieldProps) {
  const errorId = `${name}-errors`;
  const invalid = Boolean(errors?.length);
  return (
    <div>
      <label htmlFor={name} className="block font-medium">
        {label}
      </label>
      {children({
        id: name,
        name,
        required: true,
        "aria-invalid": invalid ? true : undefined,
        "aria-describedby": invalid ? errorId : undefined,
        className: "mt-1 block w-full rounded border border-line-strong px-3 py-2",
      })}
      {invalid ? (
        <p id={errorId} className="mt-1 text-sm text-danger">
          {errors?.join(" ")}
        </p>
      ) : null}
    </div>
  );
}
