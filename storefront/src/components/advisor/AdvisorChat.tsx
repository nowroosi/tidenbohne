"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Icon } from "@/components/ui/Icon";
import { IconButton } from "@/components/ui/IconButton";
import { useAdvisor, type AdvisorMessage } from "./AdvisorProvider";
import {
  ADVISOR_SUGGESTIONS,
  AdvisorMark,
  AdvisorNoMatch,
  AdvisorProductCard,
  SuggestionChips,
  TypingIndicator,
} from "./parts";

function Message({ message }: { message: AdvisorMessage }) {
  if (message.role === "user") {
    return (
      <div className="flex animate-[tb-pop_var(--duration-base)_var(--ease-out)] justify-end motion-reduce:animate-none">
        <div className="max-w-[85%] rounded-lg rounded-br-sm bg-primary px-4 py-3 text-label leading-[22px] font-normal text-on-primary">
          <span className="sr-only">Du: </span>
          {message.text}
        </div>
      </div>
    );
  }
  const recommendations = message.recommendations ?? [];
  return (
    <div className="flex animate-[tb-pop_var(--duration-base)_var(--ease-out)] items-start gap-2 motion-reduce:animate-none">
      <AdvisorMark />
      <div className="flex min-w-0 flex-1 flex-col gap-3">
        <span className="sr-only">Berater:</span>
        <div
          className={
            "max-w-[85%] self-start rounded-lg rounded-tl-sm border px-4 py-3 text-label leading-[22px] font-normal " +
            (message.error
              ? "border-transparent bg-danger-soft"
              : "border-border bg-surface-raised")
          }
        >
          {message.reply}
        </div>
        {recommendations.length > 0 && (
          <div className="grid grid-cols-2 gap-2">
            {recommendations.map(({ product }) => (
              <AdvisorProductCard key={product.id} product={product} />
            ))}
          </div>
        )}
        {message.why && recommendations.length > 0 && (
          <p className="flex items-start gap-2 text-body-sm">
            <Icon name="check-circle" size={18} className="mt-px text-success" />
            {message.why}
          </p>
        )}
        {message.noMatch && <AdvisorNoMatch alternatives={message.noMatch.alternatives} />}
      </div>
    </div>
  );
}

/**
 * Advisor chat (design system: AdvisorChat): primary head, conversation on
 * background, suggestion chips, input pill and AI note. Panel (420 × 680)
 * from md, full screen on small screens. Native <dialog>: modal, Escape closes.
 */
export function AdvisorChat() {
  const { open, messages, typing, closeAdvisor, send, reset } = useAdvisor();
  const dialog = useRef<HTMLDialogElement>(null);
  const log = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const [text, setText] = useState("");
  const pathname = usePathname();

  useEffect(() => {
    const element = dialog.current;
    if (!element) return;
    if (open && !element.open) {
      element.showModal();
      input.current?.focus();
    }
    if (!open && element.open) element.close();
  }, [open]);

  // Clicking a product link navigates away: close the chat.
  useEffect(() => {
    closeAdvisor();
  }, [pathname]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (log.current) log.current.scrollTop = log.current.scrollHeight;
  }, [messages.length, typing, open]);

  const askedSomething = messages.some((m) => m.role === "user");
  const submit = (value: string) => {
    if (!value.trim() || typing) return;
    send(value);
    setText("");
  };

  return (
    <dialog
      ref={dialog}
      aria-label="Frag die Tidenbohne – KI-Kaufberater"
      onClose={closeAdvisor}
      onClick={(event) => {
        if (event.target === dialog.current) closeAdvisor();
      }}
      className="m-0 h-dvh max-h-none w-full max-w-none bg-surface-raised p-0 text-ink backdrop:bg-overlay open:flex open:flex-col md:top-auto md:right-8 md:bottom-8 md:left-auto md:h-[680px] md:max-h-[calc(100dvh-4rem)] md:w-(--panel-width) md:rounded-xl md:shadow-md md:open:animate-[tb-slide-in_var(--duration-base)_var(--ease-out)]"
    >
      <div className="flex items-center gap-3 bg-primary py-4 pr-2 pl-5 text-on-primary">
        <AdvisorMark size="lg" />
        <div className="min-w-0 flex-1">
          <h2 className="font-serif text-[19px] leading-6 font-semibold">Frag die Tidenbohne</h2>
          <p className="inline-flex items-center gap-1.5 text-caption opacity-85">
            <span aria-hidden="true" className="size-[7px] rounded-full bg-success-soft" />
            KI-Kaufberater · online
          </p>
        </div>
        <IconButton
          icon="refresh"
          label="Neues Gespräch"
          size={18}
          onClick={reset}
          className="text-on-primary hover:bg-primary-hover focus-visible:shadow-[0_0_0_2px_var(--on-primary)]"
        />
        <IconButton
          icon="close"
          label="Berater schließen"
          onClick={closeAdvisor}
          className="text-on-primary hover:bg-primary-hover focus-visible:shadow-[0_0_0_2px_var(--on-primary)]"
        />
      </div>

      <div
        ref={log}
        aria-live="polite"
        className="flex flex-1 flex-col gap-4 overflow-y-auto bg-background px-4 py-5"
      >
        {messages.map((message, index) => (
          <Message key={index} message={message} />
        ))}
        {typing && <TypingIndicator />}
      </div>

      {!askedSomething && (
        <SuggestionChips
          items={ADVISOR_SUGGESTIONS}
          onPick={submit}
          className="[scrollbar-width:none] flex-nowrap overflow-x-auto bg-background px-4 pt-3"
        />
      )}

      <form
        onSubmit={(event) => {
          event.preventDefault();
          submit(text);
        }}
        className="flex items-center gap-2 bg-background px-4 pt-3 pb-4"
      >
        <div className="flex h-[50px] flex-1 items-center rounded-full border-[1.5px] border-border-strong bg-surface-raised pr-[5px] pl-4 focus-within:border-focus focus-within:shadow-[0_0_0_3px_var(--primary-soft)]">
          <input
            ref={input}
            value={text}
            onChange={(event) => setText(event.target.value)}
            maxLength={500}
            aria-label="Nachricht an den Berater"
            placeholder="Wie trinkst du deinen Kaffee?"
            className="h-full min-w-0 flex-1 bg-transparent text-body text-ink placeholder:text-ink-muted focus:outline-none"
          />
          <button
            type="submit"
            disabled={!text.trim() || typing}
            aria-label="Senden"
            className="relative inline-flex size-10 flex-none cursor-pointer items-center justify-center rounded-full bg-primary text-on-primary after:absolute after:-inset-0.5 after:content-[''] hover:bg-primary-hover focus-visible:focus-ring disabled:cursor-not-allowed disabled:bg-surface disabled:text-ink-muted"
          >
            <Icon name="send" size={18} />
          </button>
        </div>
      </form>
      <p className="bg-background px-4 pb-3 text-center text-caption text-ink-muted">
        KI-Antworten können ungenau sein.
      </p>
    </dialog>
  );
}
