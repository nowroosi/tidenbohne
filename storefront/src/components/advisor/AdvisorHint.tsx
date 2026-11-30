"use client";

import { Button } from "@/components/ui/Button";
import { useAdvisor } from "./AdvisorProvider";
import { AdvisorMark } from "./parts";

/**
 * Hint box on category and product pages (design system: advisor hints on
 * coffee-soft). Opens the chat, optionally with a prepared question.
 */
export function AdvisorHint({ text, question }: { text: string; question?: string }) {
  const { openAdvisor } = useAdvisor();
  return (
    <div className="grid gap-3 rounded-lg bg-coffee-soft p-4">
      <p className="flex items-start gap-2 text-body-sm">
        <AdvisorMark size="sm" />
        <span>{text}</span>
      </p>
      <Button
        variant="secondary"
        size="sm"
        iconLeft="advisor"
        onClick={() => openAdvisor(question)}
      >
        Frag die Tidenbohne
      </Button>
    </div>
  );
}
