import type { ReactNode } from "react";
import { cx } from "@/lib/cx";
import { Icon } from "./Icon";

export type PhotoArt = "roast" | "cup" | "farm" | "harbor" | "beans" | "people";

// Line drawings copied verbatim from the design system (PhotoSlot).
const ART: Record<PhotoArt, ReactNode> = {
  roast: (
    <>
      <path d="M40 140h120l-10 30H50z" />
      <path d="M60 140c0-34 18-58 40-58s40 24 40 58" />
      <path d="M100 82V60" />
      <path d="M86 52c4-8 24-8 28 0" />
      <path d="M70 120h60" />
      <path d="M150 100l24-14" />
    </>
  ),
  cup: (
    <>
      <path d="M50 90h90v30a40 40 0 0 1-40 40h-10a40 40 0 0 1-40-40z" />
      <path d="M140 100h12a16 16 0 0 1 0 32h-14" />
      <path d="M36 172h128" />
      <path d="M80 44c-6 8 6 14 0 24M100 40c-6 8 6 14 0 24M120 44c-6 8 6 14 0 24" />
    </>
  ),
  farm: (
    <>
      <path d="M20 160c30-40 60-60 90-60s50 20 70 60" />
      <path d="M60 160c20-26 40-38 60-38" />
      <path d="M100 100V60" />
      <path d="M100 70c-14-2-22-10-24-22 14 0 22 8 24 22zM100 64c14-2 22-10 24-22-14 0-22 8-24 22z" />
      <circle cx="150" cy="50" r="12" />
    </>
  ),
  harbor: (
    <>
      <path d="M40 150V70l20-14v94" />
      <path d="M60 70h60" />
      <path d="M120 70v20" />
      <path d="M110 90h20v20h-20z" />
      <path d="M140 150v-40h36v40" />
      <path d="M20 168q10-8 20 0t20 0 20 0 20 0 20 0 20 0 20 0 20 0" />
    </>
  ),
  beans: (
    <>
      <ellipse cx="80" cy="100" rx="26" ry="36" transform="rotate(-25 80 100)" />
      <path d="M66 70c-8 20 12 40 4 60" transform="rotate(-25 80 100)" />
      <ellipse cx="130" cy="120" rx="24" ry="33" transform="rotate(30 130 120)" />
      <path d="M126 90c-8 18 12 38 4 58" transform="rotate(30 130 120)" />
    </>
  ),
  people: (
    <>
      <circle cx="72" cy="70" r="18" />
      <path d="M40 150c0-28 14-44 32-44s32 16 32 44" />
      <circle cx="134" cy="76" r="16" />
      <path d="M110 150c2-24 12-38 24-38s26 14 28 38" />
    </>
  ),
};

const TONES = {
  coffee: "bg-coffee-soft text-coffee",
  harbor: "bg-primary-soft text-primary",
  kraft: "bg-surface text-coffee",
};
const RATIOS = {
  landscape: "aspect-[4/3]",
  portrait: "aspect-[4/5]",
  square: "aspect-square",
  wide: "aspect-video",
};

const RADIUS = { sm: "rounded-sm", md: "rounded-md", lg: "rounded-lg", xl: "rounded-xl" };

interface PhotoSlotProps {
  label: string;
  /** Corner radius; radius-xl by default (design system: photos). */
  radius?: keyof typeof RADIUS;
  /** Hide the "Foto: …" label (small thumbnails). */
  hideLabel?: boolean;
  art?: PhotoArt;
  tone?: keyof typeof TONES;
  ratio?: keyof typeof RATIOS;
  className?: string;
}

/** Placeholder for real photography, replaced 1:1 by photos later (design system: PhotoSlot). */
export function PhotoSlot({
  label,
  art = "cup",
  tone = "coffee",
  ratio = "landscape",
  radius = "xl",
  hideLabel,
  className,
}: PhotoSlotProps) {
  return (
    <span
      role="img"
      aria-label={`Platzhalter: ${label}`}
      className={cx(
        "relative flex w-full items-center justify-center overflow-hidden",
        RADIUS[radius],
        TONES[tone],
        RATIOS[ratio],
        className,
      )}
    >
      <svg
        viewBox="0 0 200 200"
        aria-hidden="true"
        className="h-auto w-[46%] max-w-[220px] opacity-90"
        fill="none"
        stroke="currentColor"
        strokeWidth={3}
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        {ART[art]}
      </svg>
      <span
        aria-hidden="true"
        hidden={hideLabel}
        className="absolute bottom-4 left-4 inline-flex h-7 items-center gap-2 rounded-full bg-surface-raised px-3 text-caption font-semibold text-ink-muted"
      >
        <Icon name="cup" size={14} />
        Foto: {label}
      </span>
    </span>
  );
}
