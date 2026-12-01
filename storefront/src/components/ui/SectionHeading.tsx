import type { ReactNode } from "react";
import { cx } from "@/lib/cx";

interface SectionHeadingProps {
  eyebrow: string;
  title: string;
  intro?: string;
  action?: ReactNode;
  center?: boolean;
  /** Heading level; h2 by default, h1 for page titles. */
  as?: "h1" | "h2";
  /** For aria-labelledby on the surrounding section. */
  titleId?: string;
}

/** Eyebrow (uppercase, coffee) above a Fraunces heading (design system: Typografie). */
export function SectionHeading({
  eyebrow,
  title,
  intro,
  action,
  center,
  as: Heading = "h2",
  titleId,
}: SectionHeadingProps) {
  return (
    <div
      className={cx(
        "mb-10 flex flex-wrap items-end justify-between gap-4",
        center && "flex-col items-center text-center",
      )}
    >
      <div className={cx("max-w-[65ch]", center && "mx-auto")}>
        <p className="mb-2 text-eyebrow text-coffee uppercase">{eyebrow}</p>
        <Heading
          id={titleId}
          className={cx("font-serif", Heading === "h1" ? "text-h1" : "text-h2")}
        >
          {title}
        </Heading>
        {intro && <p className="mt-3 text-body-lg text-ink-muted">{intro}</p>}
      </div>
      {action}
    </div>
  );
}
