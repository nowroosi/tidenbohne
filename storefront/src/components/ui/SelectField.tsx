import { useId, type SelectHTMLAttributes } from "react";
import { cx } from "@/lib/cx";
import { Icon } from "./Icon";

interface SelectFieldProps extends SelectHTMLAttributes<HTMLSelectElement> {
  label: string;
  options: ReadonlyArray<{ value: string; label: string }>;
}

/**
 * Native select for forms: the design system's SortSelect in its `block`
 * variant (pill, border-strong, chevron), with the label above like TextField.
 */
export function SelectField({ label, options, id, className, ...select }: SelectFieldProps) {
  const generated = useId();
  const selectId = id ?? generated;
  return (
    <div className={cx("grid content-start gap-2", className)}>
      <label htmlFor={selectId} className="text-label font-bold">
        {label}
      </label>
      <div className="relative flex items-center">
        <select
          id={selectId}
          className="h-(--control-md) w-full cursor-pointer appearance-none rounded-full border-[1.5px] border-border-strong bg-surface-raised pr-11 pl-5 text-body text-ink hover:border-ink focus-visible:focus-ring"
          {...select}
        >
          {options.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
        <Icon name="chevron-down" size={18} className="pointer-events-none absolute right-4" />
      </div>
    </div>
  );
}
