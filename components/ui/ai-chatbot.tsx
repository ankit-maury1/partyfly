"use client";

import { FormEvent, useEffect, useRef, useState } from "react";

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

function renderAssistantText(text: string) {
  const linkPattern = /(\[([^\]]+)\]\((https?:\/\/[^\s)]+|\/[^)\s]+)\)|https?:\/\/\S+)/g;
  const content: React.ReactNode[] = [];
  let lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = linkPattern.exec(text)) !== null) {
    if (match.index > lastIndex) content.push(text.slice(lastIndex, match.index));
    const href = match[3] || match[0];
    const safeHref = href.startsWith("http://localhost:3000/")
      ? href.replace("http://localhost:3000", "")
      : href;
    const label = match[2] || match[0];
    content.push(
      <a
        key={`${href}-${match.index}`}
        href={safeHref}
        target={safeHref.startsWith("http") ? "_blank" : undefined}
        rel={safeHref.startsWith("http") ? "noopener noreferrer" : undefined}
        className="break-all font-semibold underline underline-offset-2"
      >
        {label}
      </a>
    );
    lastIndex = match.index + match[0].length;
  }

  if (lastIndex < text.length) content.push(text.slice(lastIndex));
  return content;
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
    <div className="fixed bottom-20 right-4 z-50 md:bottom-6 md:right-24">
      {open && (
        <section
          role="dialog"
          aria-label="Partyfly AI assistant"
          className="mb-3 flex h-[min(680px,calc(100vh-7rem))] w-[calc(100vw-2rem)] max-w-[390px] flex-col overflow-hidden rounded-3xl border shadow-2xl"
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
                  <span className="block whitespace-pre-wrap break-words [overflow-wrap:anywhere]">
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

      <button type="button" onClick={() => setOpen((current) => !current)} aria-label={open ? "Close Partyfly assistant" : "Open Partyfly assistant"} aria-expanded={open} className="ml-auto flex h-14 w-14 items-center justify-center rounded-full bg-linear-to-br from-(--pf-gradient-start) via-(--pf-gradient-mid) to-(--pf-gradient-end) text-white shadow-xl shadow-pf-accent/30 transition hover:scale-105 active:scale-95">
        <svg className="h-7 w-7" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M7 17.5L4 20l.7-4.1A8.5 8.5 0 1 1 20.5 12" /><path d="M8 10h8M8 13h5" /></svg>
      </button>
    </div>
  );
}
