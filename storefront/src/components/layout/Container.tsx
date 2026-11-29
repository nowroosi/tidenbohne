import type { ElementType, ReactNode } from "react";
import { cx } from "@/lib/cx";

/** Page width (container-max) with side padding space-4 / space-8. */
export function Container({
  as: Tag = "div",
  className,
  children,
}: {
  as?: ElementType;
  className?: string;
  children: ReactNode;
}) {
  return (
    <Tag className={cx("mx-auto w-full max-w-(--container-max) px-4 md:px-8", className)}>
      {children}
    </Tag>
  );
}
