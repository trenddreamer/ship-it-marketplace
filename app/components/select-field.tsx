import { Field } from "./field";

/** A choice: shown as itself, or as `label` when it sends a different `value`. */
export type SelectOption = string | { value: string; label: string };

interface SelectFieldProps {
  label: string;
  name: string;
  /** The control's id; defaults to `name`. Give one when the field repeats on a page. */
  id?: string;
  options: readonly SelectOption[];
  /** What the field starts on; nothing chosen when missing and there is a placeholder. */
  defaultValue?: string;
  /**
   * What the empty first choice says, e.g. "Choose your Town". Without one,
   * there is no empty choice and the field starts on its first option.
   */
  placeholder?: string;
  /** Sets the label and a small select on one line, in a row of controls. */
  inline?: boolean;
  autoComplete?: string;
  /** The field's errors from the action, shown under it. */
  errors?: string[];
}

/** A labelled, required choice from a fixed list, with its errors, for the app's forms. */
export function SelectField({
  label,
  name,
  id,
  options,
  defaultValue,
  placeholder,
  inline,
  autoComplete,
  errors,
}: SelectFieldProps) {
  return (
    <Field label={label} name={name} id={id} inline={inline} errors={errors}>
      {(control) => (
        <select
          autoComplete={autoComplete}
          defaultValue={defaultValue ?? (placeholder === undefined ? undefined : "")}
          {...control}
          className={inline ? control.className : `${control.className} h-[42px] bg-raised`}
        >
          {placeholder === undefined ? null : (
            <option value="" disabled>
              {placeholder}
            </option>
          )}
          {options.map((option) => {
            const choice = typeof option === "string" ? { value: option, label: option } : option;
            return (
              <option key={choice.value} value={choice.value}>
                {choice.label}
              </option>
            );
          })}
        </select>
      )}
    </Field>
  );
}
