"use client";

import { FormEvent, ReactNode, useEffect, useRef, useState } from "react";

// ─── Types ───────────────────────────────────────────────────────────────────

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

// ─── Link Safety ─────────────────────────────────────────────────────────────

function safeHref(href: string) {
  if (href.startsWith("http://localhost:3000/"))
    return href.replace("http://localhost:3000", "");
  return /^(https?:\/\/|\/(?!\/))/.test(href) ? href : null;
}

// ─── Inline Markdown Renderer ────────────────────────────────────────────────

function renderInlineMarkdown(text: string, keyPrefix: string): ReactNode[] {
  const inlinePattern =
    /(\[([^\]]+)\]\((https?:\/\/[^\s)]+|\/[^)\s]+)\)|https?:\/\/\S+|`[^`]+`|\*\*[^*]+\*\*|__[^_]+__|\*[^*]+\*|_[^_]+_)/g;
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
          className="break-all font-semibold underline underline-offset-2 text-pf-accent hover:opacity-80"
        >
          {match[2] || token}
        </a>
      );
    } else if (token.startsWith("**") || token.startsWith("__")) {
      content.push(
        <strong key={`${keyPrefix}-strong-${match.index}`}>{token.slice(2, -2)}</strong>
      );
    } else if (token.startsWith("*") || token.startsWith("_")) {
      content.push(
        <em key={`${keyPrefix}-em-${match.index}`}>{token.slice(1, -1)}</em>
      );
    } else if (token.startsWith("`")) {
      content.push(
        <code
          key={`${keyPrefix}-code-${match.index}`}
          className="rounded bg-black/10 dark:bg-white/10 px-1 py-0.5 text-[0.9em]"
        >
          {token.slice(1, -1)}
        </code>
      );
    }
    lastIndex = match.index + match[0].length;
  }

  if (lastIndex < text.length) content.push(text.slice(lastIndex));
  return content;
}

// ─── Assistant Message Markdown Renderer ─────────────────────────────────────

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
      <List
        key={`list-${blocks.length}`}
        className={`${ordered ? "list-decimal" : "list-disc"} my-1.5 space-y-1 pl-5`}
      >
        {list.map((item, i) => (
          <li key={`${item.marker}-${i}`}>
            {renderInlineMarkdown(item.text, `list-${blocks.length}-${i}`)}
          </li>
        ))}
      </List>
    );
    list = [];
  };

  const flushCode = () => {
    if (!codeLines.length) return;
    blocks.push(
      <pre
        key={`code-block-${blocks.length}`}
        className="my-2 overflow-x-auto rounded-xl bg-black/10 dark:bg-white/10 p-3 text-xs"
      >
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
    if (inCode) { codeLines.push(line); return; }

    const listMatch = line.match(/^\s*([-*+]|\d+\.)\s+(.+)$/);
    if (listMatch) { list.push({ marker: listMatch[1], text: listMatch[2] }); return; }

    flushList();
    if (!line.trim()) return;

    const heading = line.match(/^\s*(#{1,3})\s+(.+)$/);
    if (heading) {
      const Heading = heading[1].length === 1 ? "h3" : "h4";
      blocks.push(
        <Heading key={`heading-${index}`} className="mb-1 mt-2 font-bold">
          {renderInlineMarkdown(heading[2], `heading-${index}`)}
        </Heading>
      );
      return;
    }

    if (line.startsWith(">")) {
      blocks.push(
        <blockquote
          key={`quote-${index}`}
          className="border-l-2 border-current/30 pl-3 italic opacity-90"
        >
          {renderInlineMarkdown(line.replace(/^>\s?/, ""), `quote-${index}`)}
        </blockquote>
      );
      return;
    }

    blocks.push(
      <p key={`paragraph-${index}`}>
        {renderInlineMarkdown(line, `paragraph-${index}`)}
      </p>
    );
  });

  if (inCode) flushCode();
  flushList();
  return <div className="space-y-1.5">{blocks}</div>;
}

// ─── Constants ───────────────────────────────────────────────────────────────

const welcomeMessage: ChatMessage = {
  role: "model",
  text: "Hi! I'm Partyfly's assistant. Tell me about your celebration, budget, or preferred theme and I'll help you find the right decoration service in Kolkata.",
};

const QUICK_PROMPTS = [
  "🎂 Birthday decoration setups",
  "💍 Romantic anniversary decor",
  "🦸 Kids superhero & princess themes",
  "💰 Balloon decor under ₹3,000",
  "📍 Do you serve all over Kolkata?",
];

// ─── Shared SVG Icons ────────────────────────────────────────────────────────

function SparkleIcon({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M9.813 15.904L9 18.75l-.813-2.846a4.5 4.5 0 00-3.09-3.09L2.25 12l2.846-.813a4.5 4.5 0 003.09-3.09L9 5.25l.813 2.846a4.5 4.5 0 003.09 3.09L15.75 12l-2.846.813a4.5 4.5 0 00-3.09 3.09z"
      />
    </svg>
  );
}

function SendIcon({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.5}>
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M6 12L3.269 3.126A59.768 59.768 0 0121.485 12 59.77 59.77 0 013.27 20.876L5.999 12zm0 0h7.5"
      />
    </svg>
  );
}

// ─── Bot Avatar (reused across messages + typing indicator) ──────────────────

function BotAvatar() {
  return (
    <div
      className="shrink-0 mb-0.5 h-6 w-6 rounded-full flex items-center justify-center shadow-sm"
      style={{
        background: "linear-gradient(135deg, var(--pf-gradient-start), var(--pf-gradient-mid))",
      }}
    >
      <SparkleIcon className="h-3 w-3 text-white" />
    </div>
  );
}

// ─── Component ───────────────────────────────────────────────────────────────

export default function AiChatbot() {
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState("");
  const [messages, setMessages] = useState<ChatMessage[]>([welcomeMessage]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const endRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // Broadcast open/close state for BottomNav or other external indicators
  useEffect(() => {
    window.dispatchEvent(
      new CustomEvent("partyfly:chatbot-state", { detail: { open } })
    );
  }, [open]);

  // External event listeners
  useEffect(() => {
    const handleOpen = () => setOpen(true);
    const handleToggle = () => setOpen((prev) => !prev);
    const handleClose = () => setOpen(false);
    window.addEventListener("partyfly:open-chatbot", handleOpen);
    window.addEventListener("partyfly:toggle-chatbot", handleToggle);
    window.addEventListener("partyfly:close-chatbot", handleClose);
    return () => {
      window.removeEventListener("partyfly:open-chatbot", handleOpen);
      window.removeEventListener("partyfly:toggle-chatbot", handleToggle);
      window.removeEventListener("partyfly:close-chatbot", handleClose);
    };
  }, []);

  // Escape key to hide
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && open) setOpen(false);
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [open]);

  // Scroll to bottom + auto-focus input when opened
  useEffect(() => {
    if (!open) return;
    const scrollTimer = setTimeout(() => {
      endRef.current?.scrollIntoView({ behavior: "smooth" });
    }, 60);
    // Auto-focus input after slide-in animation completes
    const focusTimer = setTimeout(() => {
      inputRef.current?.focus();
    }, 320);
    return () => {
      clearTimeout(scrollTimer);
      clearTimeout(focusTimer);
    };
  }, [open, messages, loading]);

  // ── Send Logic ─────────────────────────────────────────────────────────────

  async function executeSend(rawText: string) {
    const text = rawText.trim();
    if (!text || loading) return;

    setInput("");
    setError("");
    setMessages((prev) => [...prev, { role: "user", text }]);
    setLoading(true);

    try {
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: text,
          // FIX: was slice(-8) — updated to match new backend MAX_HISTORY of 6
          history: messages
            .slice(-6)
            .map(({ role, text: t }) => ({ role, text: t })),
        }),
      });

      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Unable to send message.");
      setMessages((prev) => [
        ...prev,
        { role: "model", text: data.message, services: data.services },
      ]);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to send message.");
    } finally {
      setLoading(false);
    }
  }

  function handleFormSubmit(e: FormEvent) {
    e.preventDefault();
    executeSend(input);
  }

  // Unread count for FAB badge (messages received while panel is hidden)
  const unreadCount = !open && messages.length > 1 ? messages.length - 1 : 0;
  // Show counter only near the character limit
  const charsLeft = 500 - input.length;
  const showCharCount = input.length > 400;

  // ── Render ─────────────────────────────────────────────────────────────────

  return (
    <>
      {/* ── Mobile Backdrop ─────────────────────────────────────────────── */}
      {open && (
        <div
          className="fixed inset-0 z-[75] bg-black/50 backdrop-blur-sm md:hidden animate-in fade-in duration-200"
          onClick={() => setOpen(false)}
          aria-hidden="true"
        />
      )}

      {/* ── Chat Panel ──────────────────────────────────────────────────── */}
      {open && (
        <section
          role="dialog"
          aria-label="Partyfly AI assistant"
          aria-modal="true"
          className={[
            // Mobile: full-width sheet rising from bottom
            "fixed inset-x-0 bottom-0 z-[80]",
            "flex flex-col overflow-hidden",
            "h-[90dvh] max-h-[920px]",
            "rounded-t-[28px] border-t",
            // Desktop: floating card — anchored bottom-right
            "md:bottom-6 md:right-6 md:left-auto md:inset-x-auto",
            "md:h-[min(680px,calc(100vh-4rem))] md:w-[440px]",
            "md:rounded-[24px] md:border",
            // Animation
            "animate-in slide-in-from-bottom duration-300",
            "transition-shadow",
          ].join(" ")}
          style={{
            background: "var(--pf-bg)",
            borderColor: "var(--pf-border)",
            // Layered shadow — heavier lift at top (mobile) + peripheral glow
            boxShadow:
              "0 -6px 32px rgba(0,0,0,0.16), 0 -1px 0 rgba(255,255,255,0.06), 0 24px 64px rgba(0,0,0,0.22)",
          }}
        >
          {/* ── Mobile Handle Bar ───────────────────────────────────────── */}
          <div
            className="flex justify-center pt-3 pb-1 md:hidden shrink-0"
            style={{
              background:
                "linear-gradient(to right, var(--pf-gradient-start), var(--pf-gradient-mid))",
            }}
          >
            <span className="h-1 w-9 rounded-full bg-white/35" />
          </div>

          {/* ── Header ──────────────────────────────────────────────────── */}
          <header
            className="relative flex shrink-0 items-center gap-3 px-5 py-3.5 text-white overflow-hidden"
            style={{
              background:
                "linear-gradient(130deg, var(--pf-gradient-start) 0%, var(--pf-gradient-mid) 55%, color-mix(in srgb, var(--pf-accent) 80%, #000) 100%)",
            }}
          >
            {/* Decorative translucent circles for depth */}
            <div className="pointer-events-none absolute -right-10 -top-10 h-36 w-36 rounded-full bg-white/[0.06]" />
            <div className="pointer-events-none absolute right-4 -bottom-6 h-20 w-20 rounded-full bg-white/[0.04]" />

            {/* Bot Avatar (header) */}
            <div className="relative shrink-0 flex h-11 w-11 items-center justify-center rounded-[14px] bg-white/15 backdrop-blur-sm border border-white/25 shadow-sm">
              <SparkleIcon className="h-5 w-5 text-white" />
              {/* Live status dot */}
              <span className="absolute -bottom-1 -right-1 flex h-3 w-3">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-60 [animation-duration:2.2s]" />
                <span className="relative flex h-3 w-3 rounded-full bg-emerald-400 border-2 border-white/80" />
              </span>
            </div>

            {/* Title + subtitle */}
            <div className="min-w-0 flex-1">
              <p className="text-[15px] font-bold leading-tight tracking-tight">
                Partyfly Assistant
              </p>
              <p className="mt-0.5 text-[11px] text-white/70 leading-none">
                Decorations &amp; booking · Kolkata
              </p>
            </div>

            {/* Minimise button */}
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Hide assistant"
              title="Minimise — conversation is kept"
              className="relative shrink-0 flex items-center gap-1.5 rounded-xl bg-white/15 hover:bg-white/25 px-3 py-1.5 text-[11px] font-semibold text-white transition-all active:scale-95 border border-white/20 backdrop-blur-sm"
            >
              <svg
                className="h-3.5 w-3.5"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth={2.5}
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M19.5 8.25l-7.5 7.5-7.5-7.5"
                />
              </svg>
              <span>Minimise</span>
            </button>
          </header>

          {/* ── Messages Area ────────────────────────────────────────────── */}
          <div
            className="flex-1 overflow-y-auto space-y-3 px-4 pt-4 pb-2 scroll-smooth"
            aria-live="polite"
          >
            {messages.map((message, index) => {
              const isUser = message.role === "user";
              return (
                <div
                  key={`${message.role}-${index}`}
                  className={`flex items-end gap-2 animate-in fade-in duration-200 ${
                    isUser ? "flex-row-reverse" : "flex-row"
                  }`}
                >
                  {/* Bot avatar mark — appears left of every assistant bubble */}
                  {!isUser && <BotAvatar />}

                  <div className={`min-w-0 ${isUser ? "max-w-[82%]" : "max-w-[88%]"}`}>
                    {/* ── Bubble ─────────────────────────────────────────── */}
                    <div
                      className={`text-sm leading-relaxed px-4 py-3 break-words [overflow-wrap:anywhere] ${
                        isUser
                          ? // User: gradient pill with tail at bottom-right
                            "rounded-2xl rounded-br-[4px] text-white shadow-sm"
                          : // Bot: clean surface card with tail at bottom-left
                            "rounded-2xl rounded-bl-[4px] shadow-sm"
                      }`}
                      style={
                        isUser
                          ? {
                              background:
                                "linear-gradient(135deg, var(--pf-gradient-start) 0%, var(--pf-gradient-mid) 100%)",
                              color: "#ffffff",
                            }
                          : {
                              background: "var(--pf-surface)",
                              color: "var(--pf-text)",
                              border: "1px solid var(--pf-border)",
                            }
                      }
                    >
                      {isUser ? message.text : renderAssistantText(message.text)}
                    </div>

                    {/* ── Service Cards ──────────────────────────────────── */}
                    {message.services && message.services.length > 0 && (
                      <div className="mt-2.5 space-y-2">
                        {message.services.map((service) => (
                          <a
                            key={service.url}
                            href={service.url}
                            className="group flex flex-col rounded-2xl border p-3.5 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-lg"
                            style={{
                              // Left accent stripe signals "this is a recommendation"
                              borderLeftWidth: "3px",
                              borderLeftColor: "var(--pf-accent)",
                              borderTopColor: "var(--pf-border)",
                              borderRightColor: "var(--pf-border)",
                              borderBottomColor: "var(--pf-border)",
                              background: "var(--pf-surface)",
                            }}
                          >
                            {/* Title + Price row */}
                            <div className="flex items-start justify-between gap-2">
                              <span
                                className="flex-1 min-w-0 text-xs font-semibold leading-snug group-hover:text-pf-accent transition-colors duration-150"
                                style={{ color: "var(--pf-text)" }}
                              >
                                {service.title}
                              </span>

                              {/* Price badge */}
                              <div className="shrink-0 text-right">
                                <span className="text-sm font-bold text-pf-accent">
                                  ₹{service.price.toLocaleString("en-IN")}
                                </span>
                                {service.originalPrice > service.price && (
                                  <span className="block text-[10px] font-normal line-through"
                                    style={{ color: "var(--pf-text-secondary)" }}>
                                    ₹{service.originalPrice.toLocaleString("en-IN")}
                                  </span>
                                )}
                                {service.withinBudget === false && (
                                  <span className="block text-[10px] font-medium text-amber-500">
                                    over budget
                                  </span>
                                )}
                              </div>
                            </div>

                            {/* Location + CTA row */}
                            <div
                              className="mt-2 flex items-center justify-between"
                              style={{ color: "var(--pf-text-secondary)" }}
                            >
                              <span className="text-[11px]">
                                📍 {service.location || "Kolkata"}
                              </span>
                              <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-pf-accent">
                                View package
                                <svg
                                  className="h-3 w-3 group-hover:translate-x-0.5 transition-transform duration-150"
                                  viewBox="0 0 24 24"
                                  fill="none"
                                  stroke="currentColor"
                                  strokeWidth={2.5}
                                >
                                  <path
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                    d="M13.5 4.5L21 12m0 0l-7.5 7.5M21 12H3"
                                  />
                                </svg>
                              </span>
                            </div>
                          </a>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              );
            })}

            {/* ── Quick Suggestion Chips ───────────────────────────────── */}
            {messages.length <= 1 && !loading && (
              <div className="mt-3 animate-in fade-in duration-300 [animation-delay:150ms]">
                <p
                  className="mb-2.5 px-1 text-[11px] font-medium"
                  style={{ color: "var(--pf-text-secondary)" }}
                >
                  Try asking about…
                </p>
                <div className="flex flex-wrap gap-2">
                  {QUICK_PROMPTS.map((promptText) => (
                    <button
                      key={promptText}
                      type="button"
                      onClick={() => executeSend(promptText)}
                      className="rounded-full border px-3.5 py-1.5 text-xs font-medium transition-all duration-150 hover:border-pf-accent hover:text-pf-accent active:scale-95 shadow-sm"
                      style={{
                        borderColor: "var(--pf-border)",
                        background: "var(--pf-surface)",
                        color: "var(--pf-text)",
                      }}
                    >
                      {promptText}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* ── Typing Indicator ─────────────────────────────────────── */}
            {loading && (
              <div className="flex items-end gap-2 animate-in fade-in duration-200">
                <BotAvatar />
                <div
                  className="inline-flex items-center gap-1.5 rounded-2xl rounded-bl-[4px] border px-4 py-3.5 shadow-sm"
                  style={{
                    borderColor: "var(--pf-border)",
                    background: "var(--pf-surface)",
                  }}
                >
                  <span className="h-1.5 w-1.5 rounded-full bg-pf-accent animate-bounce [animation-delay:-0.3s]" />
                  <span className="h-1.5 w-1.5 rounded-full bg-pf-accent animate-bounce [animation-delay:-0.15s]" />
                  <span className="h-1.5 w-1.5 rounded-full bg-pf-accent animate-bounce" />
                </div>
              </div>
            )}

            <div ref={endRef} />
          </div>

          {/* ── Error Banner ─────────────────────────────────────────────── */}
          {error && (
            <div
              className="mx-4 mb-2 flex items-center gap-2 rounded-xl px-3 py-2.5 text-xs font-medium border animate-in fade-in duration-150"
              style={{
                color: "rgb(220 38 38)",
                background: "rgba(220, 38, 38, 0.06)",
                borderColor: "rgba(220, 38, 38, 0.15)",
              }}
            >
              <svg
                className="h-3.5 w-3.5 shrink-0"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth={2.5}
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M12 9v3.75m9-.75a9 9 0 11-18 0 9 9 0 0118 0zm-9 3.75h.008v.008H12v-.008z"
                />
              </svg>
              <span>{error}</span>
            </div>
          )}

          {/* ── Input Form ───────────────────────────────────────────────── */}
          <form
            onSubmit={handleFormSubmit}
            className="shrink-0 flex items-center gap-2 border-t px-3 py-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] md:pb-3"
            style={{
              borderColor: "var(--pf-border)",
              background: "var(--pf-surface)",
            }}
          >
            {/* Input wrapper — relative so char counter can float inside */}
            <div className="relative min-w-0 flex-1">
              <input
                ref={inputRef}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                maxLength={500}
                placeholder="Ask about themes, budget, decor…"
                className="w-full rounded-2xl border bg-transparent py-2.5 text-sm outline-none transition-colors focus:border-pf-accent"
                // Pad right extra when counter is showing so text doesn't underlap it
                style={{
                  paddingLeft: "1rem",
                  paddingRight: showCharCount ? "2.75rem" : "1rem",
                  borderColor: "var(--pf-border)",
                  color: "var(--pf-text)",
                }}
                aria-label="Message Partyfly assistant"
              />

              {/* Character counter — only shown when approaching limit */}
              {showCharCount && (
                <span
                  className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-[10px] font-mono tabular-nums transition-colors"
                  style={{
                    color: charsLeft <= 20 ? "rgb(239 68 68)" : "var(--pf-text-secondary)",
                  }}
                >
                  {charsLeft}
                </span>
              )}
            </div>

            {/* Send button */}
            <button
              type="submit"
              disabled={loading || !input.trim()}
              aria-label="Send message"
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl text-white shadow-sm transition-all hover:opacity-90 active:scale-95 disabled:opacity-30"
              style={{
                background:
                  "linear-gradient(135deg, var(--pf-gradient-start), var(--pf-gradient-mid))",
              }}
            >
              <SendIcon className="h-4 w-4" />
            </button>
          </form>
        </section>
      )}

      {/* ── Desktop Floating Action Button ──────────────────────────────── */}
      {!open && (
        <div className="group fixed bottom-[92px] right-6 sm:bottom-[110px] sm:right-8 z-50 hidden md:flex items-center justify-center">
          {/* Hover tooltip */}
          <span
            className="pointer-events-none absolute right-full mr-3 hidden whitespace-nowrap rounded-xl px-3 py-1.5 text-xs font-semibold text-white shadow-xl backdrop-blur-md border border-white/10 animate-in fade-in duration-150 md:group-hover:block"
            style={{ background: "rgba(20, 10, 28, 0.90)" }}
          >
            Partyfly Assistant
          </span>

          <button
            type="button"
            onClick={() => setOpen(true)}
            aria-label="Open Partyfly assistant"
            aria-expanded={false}
            className="relative flex h-14 w-14 sm:h-16 sm:w-16 items-center justify-center rounded-full text-white transition-all duration-300 hover:scale-110 active:scale-95 border border-white/20"
            style={{
              background:
                "linear-gradient(135deg, var(--pf-gradient-start), var(--pf-gradient-mid))",
              // Soft ambient glow — not aggressive, reads as premium
              boxShadow:
                "0 4px 20px rgba(0,0,0,0.22), 0 8px 32px rgba(0,0,0,0.12), 0 0 0 0 transparent",
            }}
          >
            {/* Soft pulse ring — replaces the aggressive animate-ping */}
            <span
              className="absolute inset-0 rounded-full border-2 border-pf-accent opacity-30 animate-pulse [animation-duration:2.8s]"
            />

            {/* Unread message count badge */}
            {unreadCount > 0 && (
              <span className="absolute -top-1.5 -right-1.5 flex h-5 w-5 items-center justify-center rounded-full bg-emerald-500 border-2 border-white text-[9px] font-bold text-white shadow-sm">
                {Math.min(unreadCount, 9)}
              </span>
            )}

            {/* Chat bubble icon */}
            <svg
              className="relative z-10 h-7 w-7 sm:h-8 sm:w-8"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M7 17.5L4 20l.7-4.1A8.5 8.5 0 1 1 20.5 12"
              />
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M8 10h8M8 13h5"
              />
            </svg>
          </button>
        </div>
      )}
    </>
  );
}



// "use client";

// import { FormEvent, ReactNode, useEffect, useRef, useState } from "react";

// type ChatMessage = {
//   role: "user" | "model";
//   text: string;
//   services?: ServiceCard[];
// };

// type ServiceCard = {
//   title: string;
//   description: string;
//   price: number;
//   originalPrice: number;
//   location: string;
//   withinBudget?: boolean;
//   url: string;
// };

// function safeHref(href: string) {
//   if (href.startsWith("http://localhost:3000/")) return href.replace("http://localhost:3000", "");
//   return /^(https?:\/\/|\/(?!\/))/.test(href) ? href : null;
// }

// function renderInlineMarkdown(text: string, keyPrefix: string): ReactNode[] {
//   const inlinePattern = /(\[([^\]]+)\]\((https?:\/\/[^\s)]+|\/[^)\s]+)\)|https?:\/\/\S+|`[^`]+`|\*\*[^*]+\*\*|__[^_]+__|\*[^*]+\*|_[^_]+_)/g;
//   const content: ReactNode[] = [];
//   let lastIndex = 0;
//   let match: RegExpExecArray | null;

//   while ((match = inlinePattern.exec(text)) !== null) {
//     if (match.index > lastIndex) content.push(text.slice(lastIndex, match.index));
//     const token = match[0];
//     const href = match[3] || (token.startsWith("http") ? token : "");
//     const normalizedHref = href ? safeHref(href) : null;

//     if (normalizedHref) {
//       content.push(
//         <a
//           key={`${keyPrefix}-link-${match.index}`}
//           href={normalizedHref}
//           target={normalizedHref.startsWith("http") ? "_blank" : undefined}
//           rel={normalizedHref.startsWith("http") ? "noopener noreferrer" : undefined}
//           className="break-all font-semibold underline underline-offset-2 text-pf-accent hover:opacity-80"
//         >
//           {match[2] || token}
//         </a>
//       );
//     } else if (token.startsWith("**") || token.startsWith("__")) {
//       content.push(<strong key={`${keyPrefix}-strong-${match.index}`}>{token.slice(2, -2)}</strong>);
//     } else if (token.startsWith("*") || token.startsWith("_")) {
//       content.push(<em key={`${keyPrefix}-em-${match.index}`}>{token.slice(1, -1)}</em>);
//     } else if (token.startsWith("`")) {
//       content.push(
//         <code key={`${keyPrefix}-code-${match.index}`} className="rounded bg-black/10 dark:bg-white/10 px-1 py-0.5 text-[0.9em]">
//           {token.slice(1, -1)}
//         </code>
//       );
//     }
//     lastIndex = match.index + match[0].length;
//   }

//   if (lastIndex < text.length) content.push(text.slice(lastIndex));
//   return content;
// }

// function renderAssistantText(text: string) {
//   const lines = text.split(/\r?\n/);
//   const blocks: ReactNode[] = [];
//   let list: { marker: string; text: string }[] = [];
//   let codeLines: string[] = [];
//   let inCode = false;

//   const flushList = () => {
//     if (!list.length) return;
//     const ordered = /^\d+\./.test(list[0].marker);
//     const List = ordered ? "ol" : "ul";
//     blocks.push(
//       <List key={`list-${blocks.length}`} className={`${ordered ? "list-decimal" : "list-disc"} my-1.5 space-y-1 pl-5`}>
//         {list.map((item, index) => (
//           <li key={`${item.marker}-${index}`}>{renderInlineMarkdown(item.text, `list-${blocks.length}-${index}`)}</li>
//         ))}
//       </List>
//     );
//     list = [];
//   };

//   const flushCode = () => {
//     if (!codeLines.length) return;
//     blocks.push(
//       <pre key={`code-block-${blocks.length}`} className="my-2 overflow-x-auto rounded-xl bg-black/10 dark:bg-white/10 p-3 text-xs">
//         <code>{codeLines.join("\n")}</code>
//       </pre>
//     );
//     codeLines = [];
//   };

//   lines.forEach((line, index) => {
//     if (line.trim().startsWith("```")) {
//       if (inCode) flushCode();
//       inCode = !inCode;
//       return;
//     }
//     if (inCode) {
//       codeLines.push(line);
//       return;
//     }
//     const listMatch = line.match(/^\s*([-*+]|\d+\.)\s+(.+)$/);
//     if (listMatch) {
//       list.push({ marker: listMatch[1], text: listMatch[2] });
//       return;
//     }
//     flushList();
//     if (!line.trim()) return;
//     const heading = line.match(/^\s*(#{1,3})\s+(.+)$/);
//     if (heading) {
//       const Heading = heading[1].length === 1 ? "h3" : "h4";
//       blocks.push(
//         <Heading key={`heading-${index}`} className="mb-1 mt-2 font-bold">
//           {renderInlineMarkdown(heading[2], `heading-${index}`)}
//         </Heading>
//       );
//       return;
//     }
//     if (line.startsWith(">")) {
//       blocks.push(
//         <blockquote key={`quote-${index}`} className="border-l-2 border-current/30 pl-3 italic opacity-90">
//           {renderInlineMarkdown(line.replace(/^>\s?/, ""), `quote-${index}`)}
//         </blockquote>
//       );
//       return;
//     }
//     blocks.push(<p key={`paragraph-${index}`}>{renderInlineMarkdown(line, `paragraph-${index}`)}</p>);
//   });

//   if (inCode) flushCode();
//   flushList();
//   return <div className="space-y-1.5">{blocks}</div>;
// }

// const welcomeMessage: ChatMessage = {
//   role: "model",
//   text: "Hi! I’m Partyfly’s assistant. Tell me about your celebration, budget, or preferred theme and I’ll help you find the right decoration service in Kolkata.",
// };

// const QUICK_PROMPTS = [
//   "🎂 Birthday decoration setups",
//   "💍 Romantic anniversary decor",
//   "🦸 Kids superhero & princess themes",
//   "💰 Balloon decor under ₹3,000",
//   "📍 Do you serve all over Kolkata?",
// ];

// export default function AiChatbot() {
//   const [open, setOpen] = useState(false);
//   const [input, setInput] = useState("");
//   // Messages are stored in React component state. They stay preserved when hidden,
//   // and reset cleanly back to initial welcome message only when the page is refreshed.
//   const [messages, setMessages] = useState<ChatMessage[]>([welcomeMessage]);
//   const [loading, setLoading] = useState(false);
//   const [error, setError] = useState("");
//   const endRef = useRef<HTMLDivElement>(null);
//   const inputRef = useRef<HTMLInputElement>(null);

//   // Broadcast state changes so BottomNav or other triggers can update their active indicators
//   useEffect(() => {
//     window.dispatchEvent(
//       new CustomEvent("partyfly:chatbot-state", { detail: { open } })
//     );
//   }, [open]);

//   // Handle external open/toggle/close events
//   useEffect(() => {
//     const handleOpen = () => setOpen(true);
//     const handleToggle = () => setOpen((prev) => !prev);
//     const handleClose = () => setOpen(false);

//     window.addEventListener("partyfly:open-chatbot", handleOpen);
//     window.addEventListener("partyfly:toggle-chatbot", handleToggle);
//     window.addEventListener("partyfly:close-chatbot", handleClose);

//     return () => {
//       window.removeEventListener("partyfly:open-chatbot", handleOpen);
//       window.removeEventListener("partyfly:toggle-chatbot", handleToggle);
//       window.removeEventListener("partyfly:close-chatbot", handleClose);
//     };
//   }, []);

//   // Handle Escape key to hide
//   useEffect(() => {
//     const handleKeyDown = (e: KeyboardEvent) => {
//       if (e.key === "Escape" && open) {
//         setOpen(false);
//       }
//     };
//     window.addEventListener("keydown", handleKeyDown);
//     return () => window.removeEventListener("keydown", handleKeyDown);
//   }, [open]);

//   // Smoothly scroll down whenever opened or messages change
//   useEffect(() => {
//     if (open) {
//       const timer = setTimeout(() => {
//         endRef.current?.scrollIntoView({ behavior: "smooth" });
//       }, 60);
//       return () => clearTimeout(timer);
//     }
//   }, [open, messages, loading]);

//   async function executeSend(rawText: string) {
//     const text = rawText.trim();
//     if (!text || loading) return;

//     setInput("");
//     setError("");
//     setMessages((current) => [...current, { role: "user", text }]);
//     setLoading(true);

//     try {
//       const response = await fetch("/api/chat", {
//         method: "POST",
//         headers: { "Content-Type": "application/json" },
//         body: JSON.stringify({
//           message: text,
//           history: messages.slice(-8).map(({ role, text: messageText }) => ({ role, text: messageText })),
//         }),
//       });

//       const data = await response.json();
//       if (!response.ok) throw new Error(data.error || "Unable to send message.");
//       setMessages((current) => [...current, { role: "model", text: data.message, services: data.services }]);
//     } catch (requestError) {
//       setError(requestError instanceof Error ? requestError.message : "Unable to send message.");
//     } finally {
//       setLoading(false);
//     }
//   }

//   function handleFormSubmit(event: FormEvent) {
//     event.preventDefault();
//     executeSend(input);
//   }

//   return (
//     <>
//       {/* ── Mobile Backdrop (closes on click) ────────────────────────── */}
//       {open && (
//         <div
//           className="fixed inset-0 z-[75] bg-black/45 backdrop-blur-xs md:hidden animate-in fade-in duration-200"
//           onClick={() => setOpen(false)}
//           aria-hidden="true"
//         />
//       )}

//       {/* ── Chat Modal / Bottom Sheet ──────────────────────────────── */}
//       {open && (
//         <section
//           role="dialog"
//           aria-label="Partyfly AI assistant"
//           aria-modal="true"
//           className="fixed inset-x-0 bottom-0 z-[80] flex h-[88dvh] max-h-[850px] flex-col overflow-hidden rounded-t-[28px] border-t shadow-2xl transition-all duration-300 animate-in slide-in-from-bottom duration-300 md:bottom-6 md:right-6 md:left-auto md:h-[min(650px,calc(100vh-4rem))] md:w-[400px] md:rounded-3xl md:border"
//           style={{
//             background: "var(--pf-bg)",
//             borderColor: "var(--pf-border)",
//             boxShadow: "0 -10px 40px rgba(0,0,0,0.22), 0 24px 80px rgba(30,16,36,.25)",
//           }}
//         >
//           {/* Mobile Sheet Drag Indicator Bar */}
//           <div className="flex justify-center pt-2 pb-0.5 md:hidden bg-gradient-to-r from-[var(--pf-gradient-start)] to-[var(--pf-gradient-mid)]">
//             <span className="h-1.5 w-12 rounded-full bg-white/35" />
//           </div>

//           {/* Header */}
//           <header className="flex items-center justify-between bg-gradient-to-r from-[var(--pf-gradient-start)] to-[var(--pf-gradient-mid)] px-4 py-3 sm:px-5 sm:py-3.5 text-white shadow-sm">
//             <div className="flex items-center gap-3 min-w-0">
//               <div className="relative flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white/15 backdrop-blur-sm border border-white/20">
//                 <svg className="h-5 w-5 text-white" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
//                   <path strokeLinecap="round" strokeLinejoin="round" d="M9.813 15.904L9 18.75l-.813-2.846a4.5 4.5 0 00-3.09-3.09L2.25 12l2.846-.813a4.5 4.5 0 003.09-3.09L9 5.25l.813 2.846a4.5 4.5 0 003.09 3.09L15.75 12l-2.846.813a4.5 4.5 0 00-3.09 3.09z" />
//                 </svg>
//                 {/* Online Indicator */}
//                 <span className="absolute -bottom-0.5 -right-0.5 flex h-2.5 w-2.5">
//                   <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
//                   <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-emerald-500 border-2 border-white" />
//                 </span>
//               </div>
//               <div className="min-w-0">
//                 <p className="text-sm font-bold truncate">Partyfly Assistant</p>
//                 <p className="text-[11px] text-white/80 truncate">
//                   Decorations, prices &amp; ideas • Kolkata
//                 </p>
//               </div>
//             </div>

//             {/* Explicit HIDE button: Minimizes without closing or clearing conversation */}
//             <button
//               type="button"
//               onClick={() => setOpen(false)}
//               aria-label="Hide assistant"
//               title="Hide assistant (keeps conversation)"
//               className="flex items-center gap-1.5 rounded-full bg-white/20 px-3 py-1.5 text-xs font-semibold text-white shadow-xs backdrop-blur-sm transition-all hover:bg-white/30 active:scale-95 border border-white/25 shrink-0"
//             >
//               <span>Hide</span>
//               <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.5}>
//                 <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 8.25l-7.5 7.5-7.5-7.5" />
//               </svg>
//             </button>
//           </header>

//           {/* Messages Container */}
//           <div className="flex-1 space-y-3 overflow-y-auto p-4" aria-live="polite">
//             {messages.map((message, index) => {
//               const isUser = message.role === "user";
//               return (
//                 <div key={`${message.role}-${index}`} className={isUser ? "ml-8" : "mr-4"}>
//                   <div
//                     className={`rounded-2xl px-4 py-2.5 text-sm leading-relaxed shadow-xs ${
//                       isUser
//                         ? "text-white rounded-br-xs"
//                         : "rounded-bl-xs"
//                     }`}
//                     style={{
//                       background: isUser
//                         ? "linear-gradient(135deg, var(--pf-accent), var(--pf-accent-hover, #a82e57))"
//                         : "var(--pf-surface)",
//                       color: isUser ? "#ffffff" : "var(--pf-text)",
//                       border: isUser ? "none" : "1px solid var(--pf-border)",
//                     }}
//                   >
//                     <span className="block break-words [overflow-wrap:anywhere]">
//                       {isUser ? message.text : renderAssistantText(message.text)}
//                     </span>
//                   </div>

//                   {/* Service Cards Recommendations */}
//                   {message.services && message.services.length > 0 && (
//                     <div className="mt-2.5 space-y-2">
//                       {message.services.map((service) => (
//                         <a
//                           key={service.url}
//                           href={service.url}
//                           className="block rounded-2xl border p-3 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md hover:border-pf-accent"
//                           style={{
//                             borderColor: "var(--pf-border)",
//                             background: "var(--pf-surface)",
//                           }}
//                         >
//                           <div className="flex items-start justify-between gap-2">
//                             <span className="text-xs font-bold leading-snug" style={{ color: "var(--pf-text)" }}>
//                               {service.title}
//                             </span>
//                             <span className="shrink-0 text-right text-xs font-bold text-pf-accent">
//                               ₹{service.price.toLocaleString("en-IN")}
//                               {service.originalPrice > service.price && (
//                                 <span className="block text-[10px] line-through text-gray-400 font-normal">
//                                   ₹{service.originalPrice.toLocaleString("en-IN")}
//                                 </span>
//                               )}
//                               {service.withinBudget === false && (
//                                 <span className="block font-normal text-amber-600 text-[10px]">over budget</span>
//                               )}
//                             </span>
//                           </div>
//                           <div className="mt-1.5 flex items-center justify-between text-[11px]" style={{ color: "var(--pf-text-secondary)" }}>
//                             <span>📍 {service.location || "Kolkata"}</span>
//                             <span className="font-semibold text-pf-accent">View package →</span>
//                           </div>
//                         </a>
//                       ))}
//                     </div>
//                   )}
//                 </div>
//               );
//             })}

//             {/* Quick Suggestion Chips (when conversation is fresh) */}
//             {messages.length <= 1 && !loading && (
//               <div className="mt-4 pt-1 space-y-2 animate-in fade-in duration-300">
//                 <p className="text-[11px] font-semibold uppercase tracking-wider" style={{ color: "var(--pf-text-secondary)" }}>
//                   Quick Suggestions
//                 </p>
//                 <div className="flex flex-wrap gap-1.5">
//                   {QUICK_PROMPTS.map((promptText) => (
//                     <button
//                       key={promptText}
//                       type="button"
//                       onClick={() => executeSend(promptText)}
//                       className="rounded-full border px-3 py-1.5 text-xs font-medium transition-all hover:border-pf-accent active:scale-95 text-left shadow-2xs"
//                       style={{
//                         borderColor: "var(--pf-border)",
//                         background: "var(--pf-surface)",
//                         color: "var(--pf-text)",
//                       }}
//                     >
//                       {promptText}
//                     </button>
//                   ))}
//                 </div>
//               </div>
//             )}

//             {/* Typing Indicator */}
//             {loading && (
//               <div
//                 className="mr-5 inline-flex items-center gap-2.5 rounded-2xl border px-4 py-2.5 text-xs shadow-xs animate-in fade-in"
//                 style={{
//                   borderColor: "var(--pf-border)",
//                   background: "var(--pf-surface)",
//                   color: "var(--pf-text-secondary)",
//                 }}
//               >
//                 <span className="flex items-center gap-1">
//                   <span className="h-1.5 w-1.5 rounded-full bg-pf-accent animate-bounce [animation-delay:-0.3s]" />
//                   <span className="h-1.5 w-1.5 rounded-full bg-pf-accent animate-bounce [animation-delay:-0.15s]" />
//                   <span className="h-1.5 w-1.5 rounded-full bg-pf-accent animate-bounce" />
//                 </span>
//                 <span className="font-medium">Finding recommendations…</span>
//               </div>
//             )}

//             <div ref={endRef} />
//           </div>

//           {/* Error Message */}
//           {error && (
//             <p role="alert" className="px-4 pb-2 text-xs font-medium text-red-500 animate-in fade-in">
//               {error}
//             </p>
//           )}

//           {/* Input Form with Mobile Safe-Area Inset Support */}
//           <form
//             onSubmit={handleFormSubmit}
//             className="flex items-center gap-2 border-t p-3 pb-[calc(0.85rem+env(safe-area-inset-bottom))] md:pb-3"
//             style={{
//               borderColor: "var(--pf-border)",
//               background: "var(--pf-surface)",
//             }}
//           >
//             <input
//               ref={inputRef}
//               value={input}
//               onChange={(event) => setInput(event.target.value)}
//               maxLength={600}
//               placeholder="Ask about themes, budget, decor..."
//               className="min-w-0 flex-1 rounded-xl border bg-transparent px-3.5 py-2.5 text-sm outline-none transition-colors focus:border-pf-accent"
//               style={{
//                 borderColor: "var(--pf-border)",
//                 color: "var(--pf-text)",
//               }}
//               aria-label="Message Partyfly assistant"
//             />
//             <button
//               type="submit"
//               disabled={loading || !input.trim()}
//               aria-label="Send message"
//               className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-pf-accent text-white shadow-sm transition-all hover:opacity-90 active:scale-95 disabled:opacity-40"
//             >
//               <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.5}>
//                 <path strokeLinecap="round" strokeLinejoin="round" d="M6 12L3.269 3.126A59.768 59.768 0 0121.485 12 59.77 59.77 0 013.27 20.876L5.999 12zm0 0h7.5" />
//               </svg>
//             </button>
//           </form>
//         </section>
//       )}

//       {/* ── Big Screens (Laptop/Desktop) Floating Icon: Positioned directly ABOVE WhatsApp ── */}
//       {!open && (
//         <div className="group fixed bottom-[92px] right-6 sm:bottom-[110px] sm:right-8 z-50 hidden md:flex items-center justify-center">
//           {/* Tooltip on hover */}
//           <span
//             className="pointer-events-none absolute right-full mr-3 hidden whitespace-nowrap rounded-xl px-3 py-1.5 text-xs font-semibold text-white shadow-xl backdrop-blur-md transition-all md:group-hover:block border border-white/10 animate-in fade-in duration-150"
//             style={{
//               background: "rgba(30, 16, 36, 0.92)",
//             }}
//           >
//             Partyfly Assistant
//           </span>

//           <button
//             type="button"
//             onClick={() => setOpen(true)}
//             aria-label="Open Partyfly assistant"
//             aria-expanded={open}
//             className="relative flex h-14 w-14 sm:h-16 sm:w-16 items-center justify-center rounded-full text-white shadow-lg shadow-pf-accent/30 transition-all duration-300 hover:scale-110 hover:shadow-xl hover:shadow-pf-accent/50 active:scale-95 border border-white/25"
//             style={{
//               background: "linear-gradient(135deg, var(--pf-gradient-start), var(--pf-gradient-mid))",
//             }}
//           >
//             {/* Subtle glow / pulse ring */}
//             <span
//               className="absolute inset-0 rounded-full opacity-40 animate-ping [animation-duration:3s]"
//               style={{ background: "var(--pf-accent)" }}
//             />

//             <svg
//               className="relative z-10 h-7 w-7 sm:h-8 sm:w-8"
//               viewBox="0 0 24 24"
//               fill="none"
//               stroke="currentColor"
//               strokeWidth="1.8"
//             >
//               <path strokeLinecap="round" strokeLinejoin="round" d="M7 17.5L4 20l.7-4.1A8.5 8.5 0 1 1 20.5 12" />
//               <path strokeLinecap="round" strokeLinejoin="round" d="M8 10h8M8 13h5" />
//             </svg>
//           </button>
//         </div>
//       )}
//     </>
//   );
// }
