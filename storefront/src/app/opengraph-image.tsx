import { ImageResponse } from "next/og";
import LOGO from "@/components/brand/logo-parts.json";

export const alt = "Tidenbohne – Kaffeerösterei aus Hamburg";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

/**
 * Share image (Open Graph) for all pages: the full logo from the design system
 * on the brand ground. ImageResponse cannot read CSS variables, so the light
 * theme token values are used directly (docs/design-system.md).
 */
const TOKENS = {
  background: "#fbf8f3",
  primary: "#1f3a4d",
  ink: "#26221f",
} as const;

export default function OpengraphImage() {
  const width = 860;
  const height = (LOGO.H / LOGO.W) * width;
  return new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        background: TOKENS.background,
        borderBottom: `24px solid ${TOKENS.primary}`,
      }}
    >
      <svg width={width} height={height} viewBox={`0 0 ${LOGO.W} ${LOGO.H}`}>
        <path fill={TOKENS.primary} d={LOGO.bean} />
        <path fill={TOKENS.background} d={LOGO.crease} />
        <path fill={TOKENS.ink} d={LOGO.word} />
        <path fill={TOKENS.ink} d={LOGO.tag} />
      </svg>
    </div>,
    size,
  );
}
