import { cx } from "@/lib/cx";
import LOGO from "./logo-parts.json";

interface LogoProps {
  /** "full" with "RÖSTEREI · HAMBURG", "word" without, "icon" bean on harbor blue. */
  variant?: "full" | "word" | "icon";
  height?: number;
  title?: string;
  /** "default" for light grounds, "inverse" for primary grounds (footer). */
  tone?: "default" | "inverse";
  className?: string;
}

/**
 * Tidenbohne logo: a coffee bean whose crease is a wave. Paths come from the
 * design system, coordinates rounded to 4 decimals (the originals carried 16
 * and cost ~43 KB of HTML per logo; renders compared pixel by pixel: at most
 * 3/255 difference on antialiased edges). Minimum height 28px; below that use
 * variant="icon".
 */
export function Logo({
  variant = "full",
  height = 40,
  title = "Tidenbohne – Rösterei Hamburg",
  tone = "default",
  className,
}: LogoProps) {
  if (variant === "icon") {
    return (
      <svg
        className={cx("block", className)}
        viewBox="0 0 64 64"
        width={height}
        height={height}
        role="img"
        aria-label={title}
      >
        <rect className="fill-primary" width="64" height="64" rx="14" />
        <path className="fill-on-primary" d={LOGO.iBean} />
        <path className="fill-primary" d={LOGO.iCrease} />
      </svg>
    );
  }
  const inverse = tone === "inverse";
  return (
    <svg
      className={cx("block", inverse ? "text-on-primary" : "text-ink", className)}
      viewBox={`0 0 ${LOGO.W} ${LOGO.H}`}
      width={(LOGO.W / LOGO.H) * height}
      height={height}
      role="img"
      aria-label={title}
    >
      <path className={inverse ? "fill-on-primary" : "fill-primary"} d={LOGO.bean} />
      <path className={inverse ? "fill-primary" : "fill-background"} d={LOGO.crease} />
      <path fill="currentColor" d={LOGO.word} />
      {variant === "full" && <path fill="currentColor" d={LOGO.tag} />}
    </svg>
  );
}
