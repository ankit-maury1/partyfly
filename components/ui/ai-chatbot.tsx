"use client";

import { FormEvent, ReactNode, useEffect, useRef, useState } from "react";

type ChatMessage = {
  role: "user" | "model";
  text: string;
  services?: ServiceCard[];
};

type ServiceCard = {
  title: string;
  description: string;
  price: number;
  originalPrice: number;
  location: string;
  withinBudget?: boolean;
  url: string;
};

function safeHref(href: string) {
  if (href.startsWith("http://localhost:3000/")) return href.replace("http://localhost:3000", "");
  return /^(https?:\/\/|\/(?!\/))/.test(href) ? href : null;
}

function renderInlineMarkdown(text: string, keyPrefix: string): ReactNode[] {
  const inlinePattern = /(\[([^\]]+)\]\((https?:\/\/[^\s)]+|\/[^)\s]+)\)|https?:\/\/\S+|`[^`]+`|\*\*[^*]+\*\*|__[^_]+__|\*[^*]+\*|_[^_]+_)/g;
  const content: ReactNode[] = [];
  let lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = inlinePattern.exec(text)) !== null) {
    if (match.index > lastIndex) content.push(text.slice(lastIndex, match.index));
    const token = match[0];
    const href = match[3] || (token.startsWith("http") ? token : "");
    const normalizedHref = href ? safeHref(href) : null;

    if (normalizedHref) {
      content.push(
        <a
          key={`${keyPrefix}-link-${match.index}`}
          href={normalizedHref}
          target={normalizedHref.startsWith("http") ? "_blank" : undefined}
          rel={normalizedHref.startsWith("http") ? "noopener noreferrer" : undefined}
          className="break-all font-semibold underline underline-offset-2"
        >
          {match[2] || token}
        </a>
      );
    } else if (token.startsWith("**") || token.startsWith("__")) {
      content.push(<strong key={`${keyPrefix}-strong-${match.index}`}>{token.slice(2, -2)}</strong>);
    } else if (token.startsWith("*") || token.startsWith("_")) {
      content.push(<em key={`${keyPrefix}-em-${match.index}`}>{token.slice(1, -1)}</em>);
    } else if (token.startsWith("`")) {
      content.push(
        <code key={`${keyPrefix}-code-${match.index}`} className="rounded bg-black/10 px-1 py-0.5 text-[0.9em]">
          {token.slice(1, -1)}
        </code>
      );
    }
    lastIndex = match.index + match[0].length;
  }

  if (lastIndex < text.length) content.push(text.slice(lastIndex));
  return content;
}

function renderAssistantText(text: string) {
  const lines = text.split(/\r?\n/);
  const blocks: ReactNode[] = [];
  let list: { marker: string; text: string }[] = [];
  let codeLines: string[] = [];
  let inCode = false;

  const flushList = () => {
    if (!list.length) return;
    const ordered = /^\d+\./.test(list[0].marker);
    const List = ordered ? "ol" : "ul";
    blocks.push(
      <List key={`list-${blocks.length}`} className={`${ordered ? "list-decimal" : "list-disc"} my-1 space-y-1 pl-5`}>
        {list.map((item, index) => <li key={`${item.marker}-${index}`}>{renderInlineMarkdown(item.text, `list-${blocks.length}-${index}`)}</li>)}
      </List>
    );
    list = [];
  };

  const flushCode = () => {
    if (!codeLines.length) return;
    blocks.push(
      <pre key={`code-block-${blocks.length}`} className="my-2 overflow-x-auto rounded-xl bg-black/10 p-3 text-xs">
        <code>{codeLines.join("\n")}</code>
      </pre>
    );
    codeLines = [];
  };

  lines.forEach((line, index) => {
    if (line.trim().startsWith("```")) {
      if (inCode) flushCode();
      inCode = !inCode;
      return;
    }
    if (inCode) {
      codeLines.push(line);
      return;
    }
    const listMatch = line.match(/^\s*([-*+]|\d+\.)\s+(.+)$/);
    if (listMatch) {
      list.push({ marker: listMatch[1], text: listMatch[2] });
      return;
    }
    flushList();
    if (!line.trim()) return;
    const heading = line.match(/^\s*(#{1,3})\s+(.+)$/);
    if (heading) {
      const Heading = heading[1].length === 1 ? "h3" : "h4";
      blocks.push(<Heading key={`heading-${index}`} className="mb-1 mt-2 font-bold">{renderInlineMarkdown(heading[2], `heading-${index}`)}</Heading>);
      return;
    }
    if (line.startsWith(">")) {
      blocks.push(<blockquote key={`quote-${index}`} className="border-l-2 border-current/30 pl-3 italic opacity-90">{renderInlineMarkdown(line.replace(/^>\s?/, ""), `quote-${index}`)}</blockquote>);
      return;
    }
    blocks.push(<p key={`paragraph-${index}`}>{renderInlineMarkdown(line, `paragraph-${index}`)}</p>);
  });

  if (inCode) flushCode();
  flushList();
  return <div className="space-y-1">{blocks}</div>;
}

const welcomeMessage: ChatMessage = {
  role: "model",
  text: "Hi! I’m Partyfly’s assistant. Tell me about your celebration, budget, or preferred theme and I’ll help you find the right service.",
};

export default function AiChatbot() {
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState("");
  const [messages, setMessages] = useState<ChatMessage[]>([welcomeMessage]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, loading]);

  useEffect(() => {
    const openFromBottomNav = () => setOpen(true);
    window.addEventListener("partyfly:open-chatbot", openFromBottomNav);
    return () => window.removeEventListener("partyfly:open-chatbot", openFromBottomNav);
  }, []);

  async function sendMessage(event: FormEvent) {
    event.preventDefault();
    const text = input.trim();
    if (!text || loading) return;

    setInput("");
    setError("");
    setMessages((current) => [...current, { role: "user", text }]);
    setLoading(true);

    try {
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: text,
          history: messages.slice(-8).map(({ role, text: messageText }) => ({ role, text: messageText })),
        }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Unable to send message.");
      setMessages((current) => [...current, { role: "model", text: data.message, services: data.services }]);
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "Unable to send message.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="fixed bottom-6 left-6 z-[70] hidden md:block">
      {open && (
        <section
          role="dialog"
          aria-label="Partyfly AI assistant"
          className="fixed inset-x-2 bottom-[calc(4.5rem+env(safe-area-inset-bottom)+0.5rem)] z-[70] flex h-[min(680px,calc(100vh-6rem))] flex-col overflow-hidden rounded-3xl border shadow-2xl sm:inset-x-auto sm:bottom-6 sm:left-6 sm:h-[min(680px,calc(100vh-3rem))] sm:w-[390px]"
          style={{ background: "var(--pf-bg)", borderColor: "var(--pf-border)", boxShadow: "0 24px 80px rgba(30,16,36,.24)" }}
        >
          <header className="flex items-center justify-between bg-linear-to-r from-(--pf-gradient-start) to-(--pf-gradient-mid) px-5 py-4 text-white">
            <div>
              <p className="text-sm font-bold">Partyfly Assistant</p>
              <p className="mt-0.5 text-[11px] text-white/75">Services, prices & ideas for your celebration</p>
            </div>
            <button type="button" onClick={() => setOpen(false)} aria-label="Close chat" className="rounded-full p-2 text-white/80 hover:bg-white/15 hover:text-white">
              <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M6 6l12 12M18 6L6 18" /></svg>
            </button>
          </header>

          <div className="flex-1 space-y-3 overflow-y-auto p-4" aria-live="polite">
            {messages.map((message, index) => (
              <div key={`${message.role}-${index}`} className={message.role === "user" ? "ml-8" : "mr-5"}>
                <div
                  className="rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed"
                  style={{
                    background: message.role === "user" ? "var(--pf-accent)" : "var(--pf-surface)",
                    color: message.role === "user" ? "white" : "var(--pf-text)",
                    border: message.role === "model" ? "1px solid var(--pf-border)" : "none",
                  }}
                >
                  <span className="block break-words [overflow-wrap:anywhere]">
                    {message.role === "model" ? renderAssistantText(message.text) : message.text}
                  </span>
                </div>
                {message.services && message.services.length > 0 && (
                  <div className="mt-2 space-y-2">
                    {message.services.map((service) => (
                      <a key={service.url} href={service.url} className="block rounded-2xl border p-3 transition hover:-translate-y-0.5 hover:border-(--pf-accent)" style={{ borderColor: "var(--pf-border)", background: "var(--pf-surface)" }}>
                        <div className="flex items-start justify-between gap-2">
                          <span className="text-xs font-bold" style={{ color: "var(--pf-text)" }}>{service.title}</span>
                          <span className="shrink-0 text-right text-xs font-bold text-pf-accent">
                            ₹{service.price.toLocaleString("en-IN")}
                            {service.withinBudget === false && <span className="block font-normal text-amber-600">over budget</span>}
                          </span>
                        </div>
                        <span className="mt-1 block text-[11px]" style={{ color: "var(--pf-text-secondary)" }}>{service.location} · View service →</span>
                      </a>
                    ))}
                  </div>
                )}
              </div>
            ))}
            {loading && <div className="mr-5 rounded-2xl border px-3.5 py-3 text-sm" style={{ borderColor: "var(--pf-border)", color: "var(--pf-text-muted)" }}>Thinking…</div>}
            <div ref={endRef} />
          </div>

          {error && <p role="alert" className="px-4 pb-2 text-xs text-red-500">{error}</p>}
          <form onSubmit={sendMessage} className="flex gap-2 border-t p-3" style={{ borderColor: "var(--pf-border)" }}>
            <input value={input} onChange={(event) => setInput(event.target.value)} maxLength={600} placeholder="Ask about a service…" className="min-w-0 flex-1 rounded-xl border bg-transparent px-3 py-2.5 text-sm outline-none focus:border-(--pf-accent)" style={{ borderColor: "var(--pf-border)", color: "var(--pf-text)" }} aria-label="Message Partyfly assistant" />
            <button type="submit" disabled={loading || !input.trim()} aria-label="Send message" className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-pf-accent text-white disabled:opacity-40">
              <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><path d="M5 12h14M13 6l6 6-6 6" /></svg>
            </button>
          </form>
        </section>
      )}

      {!open && (
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-label="Open Partyfly assistant"
          aria-expanded={open}
          className="flex h-14 w-14 items-center justify-center rounded-full border bg-linear-to-br from-(--pf-gradient-start) via-(--pf-gradient-mid) to-(--pf-gradient-end) text-white shadow-xl shadow-pf-accent/30 transition hover:scale-105 active:scale-95 sm:h-16 sm:w-16"
          style={{ borderColor: "rgba(255,255,255,0.3)" }}
        >
          <svg className="h-7 w-7 sm:h-8 sm:w-8" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M7 17.5L4 20l.7-4.1A8.5 8.5 0 1 1 20.5 12" /><path d="M8 10h8M8 13h5" /></svg>
        </button>
      )}
    </div>
  );
}
