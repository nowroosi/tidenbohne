import type { Metadata } from "next";
import { DM_Sans, Fraunces } from "next/font/google";
import { SITE_DESCRIPTION, SITE_URL, openGraph } from "@/lib/site";
import "./globals.css";

// Fonts as defined in docs/design-system.md (self-hosted by next/font).
const fraunces = Fraunces({
  subsets: ["latin"],
  axes: ["SOFT", "opsz"],
  variable: "--font-fraunces",
  display: "swap",
});

const dmSans = DM_Sans({
  subsets: ["latin"],
  variable: "--font-dm-sans",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: "Tidenbohne – Kaffeerösterei aus Hamburg", template: "%s · Tidenbohne" },
  description: SITE_DESCRIPTION,
  applicationName: "Tidenbohne",
  openGraph: openGraph(),
  twitter: { card: "summary_large_image" },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="de"
      className={`${fraunces.variable} ${dmSans.variable} h-full`}
      suppressHydrationWarning
    >
      <head>
        {/* Marks that JavaScript runs, so scroll reveals may start hidden (see Reveal). */}
        <script
          dangerouslySetInnerHTML={{ __html: "document.documentElement.classList.add('js')" }}
        />
      </head>
      <body className="flex min-h-full flex-col">{children}</body>
    </html>
  );
}
