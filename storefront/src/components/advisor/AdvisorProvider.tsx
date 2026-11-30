"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import type { AdvisorResponse, AdvisorTurn } from "@tidenbohne/catalog";
import { ADVISOR_LIMITS } from "@tidenbohne/catalog";

export type AdvisorMessage =
  | { role: "user"; text: string }
  | ({ role: "advisor"; error?: boolean } & Partial<AdvisorResponse> & { reply: string });

interface AdvisorContextValue {
  open: boolean;
  messages: AdvisorMessage[];
  typing: boolean;
  openAdvisor: (question?: string) => void;
  closeAdvisor: () => void;
  send: (text: string) => void;
  reset: () => void;
}

const AdvisorContext = createContext<AdvisorContextValue | null>(null);

export function useAdvisor(): AdvisorContextValue {
  const context = useContext(AdvisorContext);
  if (!context) throw new Error("useAdvisor must be used inside <AdvisorProvider>");
  return context;
}

const WELCOME_TEXT =
  "Moin! Ich helfe dir, deinen Kaffee zu finden. Wie bereitest du ihn zu, und was magst du?";
const WELCOME: AdvisorMessage = { role: "advisor", reply: WELCOME_TEXT };

/** The conversation lives in this browser tab only (sessionStorage), never on a server. */
const STORAGE_KEY = "tb-advisor";

function load(): AdvisorMessage[] {
  try {
    const stored = JSON.parse(sessionStorage.getItem(STORAGE_KEY) ?? "null");
    return Array.isArray(stored) && stored.length > 0 ? stored : [WELCOME];
  } catch {
    return [WELCOME];
  }
}

/** Turns for the advisor: plain texts of earlier user questions and replies. */
function toHistory(messages: AdvisorMessage[]): AdvisorTurn[] {
  return messages
    .filter((m) => !(m.role === "advisor" && (m.error || m.reply === WELCOME_TEXT)))
    .map((m): AdvisorTurn =>
      m.role === "user" ? { role: "user", text: m.text } : { role: "assistant", text: m.reply },
    )
    .slice(-ADVISOR_LIMITS.historyMaxTurns);
}

export function AdvisorProvider({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<AdvisorMessage[]>([WELCOME]);
  const [typing, setTyping] = useState(false);
  const loaded = useRef(false);
  const messagesRef = useRef(messages);

  // The stored conversation is loaded on first use (opening or sending), not on
  // mount: the server render always starts with the welcome message.
  const ensureLoaded = useCallback((): AdvisorMessage[] => {
    if (!loaded.current) {
      loaded.current = true;
      const stored = load();
      messagesRef.current = stored;
      setMessages(stored);
      return stored;
    }
    return messagesRef.current;
  }, []);

  useEffect(() => {
    messagesRef.current = messages;
    // Never overwrite a stored conversation before it was loaded.
    if (!loaded.current) return;
    try {
      sessionStorage.setItem(STORAGE_KEY, JSON.stringify(messages));
    } catch {
      // Private mode or full storage: the conversation simply isn't kept.
    }
  }, [messages]);

  const send = useCallback(
    (raw: string) => {
      const text = raw.trim().slice(0, ADVISOR_LIMITS.messageMaxLength);
      if (!text) return;
      const history = toHistory(ensureLoaded());
      setMessages((current) => [...current, { role: "user", text }]);
      setTyping(true);
      void (async () => {
        let reply: AdvisorMessage;
        try {
          const response = await fetch("/api/berater", {
            method: "POST",
            headers: { "content-type": "application/json" },
            body: JSON.stringify({ message: text, history }),
          });
          const data = (await response.json()) as AdvisorResponse | { error: string };
          reply =
            "error" in data
              ? { role: "advisor", reply: data.error, error: true }
              : { role: "advisor", ...data };
        } catch {
          reply = {
            role: "advisor",
            reply: "Ich bin gerade nicht erreichbar. Versuch es bitte gleich noch einmal.",
            error: true,
          };
        }
        setMessages((current) => [...current, reply]);
        setTyping(false);
      })();
    },
    [ensureLoaded],
  );

  const value = useMemo<AdvisorContextValue>(
    () => ({
      open,
      messages,
      typing,
      openAdvisor: (question) => {
        ensureLoaded();
        setOpen(true);
        if (question) send(question);
      },
      closeAdvisor: () => setOpen(false),
      send,
      reset: () => {
        loaded.current = true;
        setMessages([WELCOME]);
      },
    }),
    [open, messages, typing, send, ensureLoaded],
  );

  return <AdvisorContext.Provider value={value}>{children}</AdvisorContext.Provider>;
}
