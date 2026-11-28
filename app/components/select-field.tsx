import { Field } from "./field";

interface SelectFieldProps {
  label: string;
  name: string;
  /** The choices, each shown as itself. */
  options: readonly string[];
  /** What the field starts on; nothing chosen when missing. */
  defaultValue?: string;
  /** What the empty first choice says, e.g. "Choose your Town". */
  placeholder: string;
  autoComplete?: string;
  /** The field's errors from the action, shown under it. */
  errors?: string[];
}

/** A labelled, required choice from a fixed list, with its errors, for the app's forms. */
export function SelectField({
  label,
  name,
  options,
  defaultValue,
  placeholder,
  autoComplete,
  errors,
}: SelectFieldProps) {
  return (
    <Field label={label} name={name} errors={errors}>
      {(control) => (
        <select
          autoComplete={autoComplete}
          defaultValue={defaultValue ?? ""}
          {...control}
          className={`${control.className} h-[42px] bg-raised`}
        >
          <option value="" disabled>
            {placeholder}
          </option>
          {options.map((option) => (
            <option key={option} value={option}>
              {option}
            </option>
          ))}
        </select>
      )}
    </Field>
  );
}
