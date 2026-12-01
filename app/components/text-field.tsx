import { Field } from "./field";

interface TextFieldProps {
  label: string;
  name: string;
  type?: "text" | "email" | "password";
  autoComplete?: string;
  multiline?: boolean;
  /** How many lines a multiline field shows. */
  rows?: number;
  minLength?: number;
  maxLength?: number;
  /** What the field starts with, e.g. the value being changed. */
  defaultValue?: string;
  /** The field's errors from the action, shown under it. */
  errors?: string[];
}

/** A labelled form field with its errors, for the app's forms. */
export function TextField({
  label,
  name,
  type = "text",
  autoComplete,
  multiline,
  rows = 3,
  minLength,
  maxLength,
  defaultValue,
  errors,
}: TextFieldProps) {
  return (
    <Field label={label} name={name} errors={errors}>
      {(control) =>
        multiline ? (
          <textarea
            rows={rows}
            minLength={minLength}
            maxLength={maxLength}
            defaultValue={defaultValue}
            {...control}
          />
        ) : (
          <input
            type={type}
            autoComplete={autoComplete}
            minLength={minLength}
            maxLength={maxLength}
            defaultValue={defaultValue}
            {...control}
          />
        )
      }
    </Field>
  );
}

/** A form-wide message, such as a refused sign-in. */
export function FormError({ message }: { message?: string }) {
  if (!message) return null;
  return (
    <p role="alert" className="rounded bg-danger-soft p-3 text-danger">
      {message}
    </p>
  );
}
