import type { ReactNode } from "react";
import { cx } from "@/lib/cx";
import { Icon } from "./Icon";
import { IconButton } from "./IconButton";
import type { IconName } from "./icons";

export type ToastTone = "success" | "info" | "warning" | "danger";

const ICON: Record<ToastTone, IconName> = {
  success: "check-circle",
  warning: "alert-triangle",
  danger: "alert-circle",
  info: "info",
};
const ICON_COLOR: Record<ToastTone, string> = {
  success: "text-success",
  warning: "text-warning",
  danger: "text-danger",
  info: "text-primary",
};

interface ToastProps {
  tone?: ToastTone;
  title: string;
  children?: ReactNode;
  action?: string;
  onAction?: () => void;
  onClose?: () => void;
}

/** Short feedback (design system: Toast). Errors stay and use role="alert". */
export function Toast({
  tone = "success",
  title,
  children,
  action,
  onAction,
  onClose,
}: ToastProps) {
  return (
    <div
      role={tone === "danger" ? "alert" : "status"}
      className={cx(
        "grid w-full max-w-[400px] grid-cols-[auto_1fr_auto] items-start gap-3 rounded-md border py-4 pr-3 pl-5 text-ink shadow-md",
        tone === "danger" ? "border-transparent bg-danger-soft" : "border-border bg-surface-raised",
      )}
    >
      <Icon name={ICON[tone]} size={22} className={cx("mt-0.5", ICON_COLOR[tone])} />
      <div>
        <p className="text-label leading-[22px] font-bold">{title}</p>
        {children && <p className="mt-0.5 text-body-sm text-ink-muted">{children}</p>}
        {action && (
          <button
            type="button"
            onClick={onAction}
            className="mt-2 cursor-pointer text-body-sm font-bold text-primary underline underline-offset-[3px] focus-visible:focus-ring"
          >
            {action}
          </button>
        )}
      </div>
      {onClose ? (
        <IconButton
          icon="close"
          label="Meldung schließen"
          size={18}
          onClick={onClose}
          className="-my-2.5 -mr-1.5"
        />
      ) : (
        <span />
      )}
    </div>
  );
}
