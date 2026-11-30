"use client";

import { useId, useState } from "react";
import { Button } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";
import { ADVISOR_HERO_ID } from "./AdvisorLauncher";
import { useAdvisor } from "./AdvisorProvider";
import { ADVISOR_SUGGESTIONS, AdvisorMark, AiNote, SuggestionChips } from "./parts";

/**
 * Advisor entry in the home page hero (design system: AdvisorHero): label,
 * question in display, intro, input pill with "Beraten lassen", suggestions
 * and the AI note. Submitting opens the chat with the question.
 */
export function AdvisorHero() {
  const { openAdvisor } = useAdvisor();
  const [question, setQuestion] = useState("");
  const titleId = useId();

  return (
    <section id={ADVISOR_HERO_ID} aria-labelledby={titleId} className="grid gap-6">
      <p className="inline-flex items-center gap-2 text-eyebrow text-coffee uppercase">
        <AdvisorMark size="sm" />
        Frag die Tidenbohne
      </p>
      <h1 id={titleId} className="font-serif text-display">
        Welcher Kaffee passt zu dir?
      </h1>
      <p className="max-w-[540px] text-body-lg text-ink-muted">
        Erzähl uns, wie du deinen Kaffee trinkst – unser Kaufberater findet in einer Minute die
        passende Sorte aus unserer Rösterei.
      </p>
      <form
        onSubmit={(event) => {
          event.preventDefault();
          if (question.trim()) {
            openAdvisor(question);
            setQuestion("");
          }
        }}
        className="flex h-(--control-lg) max-w-[620px] items-center gap-2 rounded-full border-[1.5px] border-border-strong bg-surface-raised pr-[5px] pl-5 shadow-sm focus-within:border-focus focus-within:shadow-[0_0_0_3px_var(--primary-soft)]"
      >
        <Icon name="advisor" size={22} className="text-primary" />
        <input
          value={question}
          onChange={(event) => setQuestion(event.target.value)}
          maxLength={500}
          aria-label="Beschreib deinen Wunschkaffee"
          placeholder="z. B. kräftig, wenig Säure, für meinen Siebträger"
          className="h-full min-w-0 flex-1 bg-transparent text-body text-ink placeholder:text-ink-muted focus:outline-none"
        />
        <Button type="submit" iconRight="arrow-right" className="h-(--control-md)">
          {/* Icon only on small screens; the text stays the accessible name (WCAG 2.5.3). */}
          <span className="sr-only sm:not-sr-only">Beraten lassen</span>
        </Button>
      </form>
      <SuggestionChips items={ADVISOR_SUGGESTIONS} onPick={(text) => openAdvisor(text)} />
      <AiNote />
    </section>
  );
}
