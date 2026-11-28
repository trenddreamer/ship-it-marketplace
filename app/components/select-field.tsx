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
  const errorId = `${name}-errors`;
  return (
    <div>
      <label htmlFor={name} className="block font-medium">
        {label}
      </label>
      <select
        id={name}
        name={name}
        required
        autoComplete={autoComplete}
        defaultValue={defaultValue ?? ""}
        aria-invalid={errors?.length ? true : undefined}
        aria-describedby={errors?.length ? errorId : undefined}
        className="mt-1 block h-[42px] w-full rounded border border-line-strong bg-raised px-3 py-2"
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
      {errors?.length ? (
        <p id={errorId} className="mt-1 text-sm text-danger">
          {errors.join(" ")}
        </p>
      ) : null}
    </div>
  );
}
