"use client";

import { useEffect, useRef, useState, type ElementType, type ReactNode } from "react";
import { cx } from "@/lib/cx";

interface RevealProps {
  as?: ElementType;
  /** Stagger in 80ms steps (0, 80, 160 …). */
  delay?: number;
  className?: string;
  children: ReactNode;
}

/**
 * Fades content in 24px from below when it scrolls into view, once
 * (design system: Reveal). Content is hidden only when JavaScript runs
 * (html.js, set in the root layout), so it stays visible without JS. With
 * prefers-reduced-motion or without IntersectionObserver it shows immediately.
 */
export function Reveal({ as: Tag = "div", delay = 0, className, children }: RevealProps) {
  const ref = useRef<HTMLElement>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const element = ref.current;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!element || reduced || !("IntersectionObserver" in window)) {
      setVisible(true);
      return;
    }
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry?.isIntersecting) {
          setVisible(true);
          observer.disconnect();
        }
      },
      { rootMargin: "0px 0px -10% 0px" },
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  return (
    <Tag
      ref={ref}
      style={delay ? { transitionDelay: `${delay}ms` } : undefined}
      className={cx(
        "transition-[opacity,translate] duration-(--duration-slow) ease-(--ease-out)",
        !visible && "in-[.js]:translate-y-6 in-[.js]:opacity-0",
        className,
      )}
    >
      {children}
    </Tag>
  );
}
