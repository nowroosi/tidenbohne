"use client";

import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { Icon } from "@/components/ui/Icon";
import { useAdvisor } from "./AdvisorProvider";

/** ID of the home page hero advisor; while it is visible the launcher stays hidden. */
export const ADVISOR_HERO_ID = "berater";

/**
 * Floating "Frag die Tidenbohne" button (design system: AdvisorLauncher):
 * 58px circle on mobile, pill with text from md. Not on the checkout page and
 * not while the hero advisor is in view.
 */
export function AdvisorLauncher() {
  const { open, openAdvisor } = useAdvisor();
  const pathname = usePathname();
  // Visibility is remembered per page, so it resets when navigating away.
  const [hero, setHero] = useState({ path: "", visible: false });
  const heroVisible = hero.path === pathname && hero.visible;

  useEffect(() => {
    const element = document.getElementById(ADVISOR_HERO_ID);
    if (!element || !("IntersectionObserver" in window)) return;
    const observer = new IntersectionObserver(([entry]) =>
      setHero({ path: pathname, visible: entry?.isIntersecting ?? false }),
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, [pathname]);

  if (open || heroVisible || pathname.startsWith("/kasse")) return null;

  return (
    <button
      type="button"
      onClick={() => openAdvisor()}
      aria-label="Frag die Tidenbohne – KI-Kaufberater öffnen"
      aria-haspopup="dialog"
      className="fixed right-4 bottom-4 z-30 inline-flex h-[58px] min-w-[58px] cursor-pointer items-center justify-center gap-2 rounded-full bg-primary text-label font-bold text-on-primary shadow-md hover:bg-primary-hover focus-visible:focus-ring md:right-8 md:bottom-8 md:pr-6 md:pl-5"
    >
      <Icon name="advisor" size={24} />
      <span aria-hidden="true" className="hidden md:inline">
        Frag die Tidenbohne
      </span>
    </button>
  );
}
