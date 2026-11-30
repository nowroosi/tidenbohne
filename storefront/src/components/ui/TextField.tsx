import { useId, type InputHTMLAttributes } from "react";
import { cx } from "@/lib/cx";
import { Icon } from "./Icon";

interface TextFieldProps extends InputHTMLAttributes<HTMLInputElement> {
  label: string;
  hint?: string;
  error?: string;
  inputClassName?: string;
}

/**
 * Input with a visible label, hint and error (design system: TextField):
 * 46px, border-strong, radius-md. Focus: focus border with a primary-soft
 * ring; error: danger border, danger-soft ring, message with icon linked via
 * aria-describedby.
 */
export function TextField({
  label,
  hint,
  error,
  id,
  className,
  inputClassName,
  ...input
}: TextFieldProps) {
  const generated = useId();
  const inputId = id ?? generated;
  const hintId = `${inputId}-hint`;
  const errorId = `${inputId}-error`;
  const describedBy = [hint && hintId, error && errorId].filter(Boolean).join(" ") || undefined;

  return (
    <div className={cx("grid content-start gap-2", className)}>
      <label htmlFor={inputId} className="text-label font-bold">
        {label}
      </label>
      <input
        id={inputId}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy}
        className={cx(
          "h-(--control-md) w-full min-w-0 rounded-md border-[1.5px] bg-surface-raised px-4 text-body text-ink placeholder:text-ink-muted focus:outline-none",
          error
            ? "border-danger focus:shadow-[0_0_0_3px_var(--danger-soft)]"
            : "border-border-strong focus:border-focus focus:shadow-[0_0_0_3px_var(--primary-soft)]",
          inputClassName,
        )}
        {...input}
      />
      {hint && (
        <p id={hintId} className="text-body-sm text-ink-muted">
          {hint}
        </p>
      )}
      {error && (
        <p id={errorId} className="flex items-start gap-2 text-body-sm text-danger">
          <Icon name="alert-circle" size={16} className="mt-0.5 flex-none" />
          {error}
        </p>
      )}
    </div>
  );
}
