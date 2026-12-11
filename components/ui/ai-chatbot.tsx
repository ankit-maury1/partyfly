"use client";

import {
  FormEvent,
  ReactNode,
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";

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
  originalPrice?: number;
  location: string;
  withinBudget?: boolean;
  url: string;
};

type HistorySessionMeta = {
  sessionId: string;
  title?: string;
  messages: { role: string; text: string; timestamp: string }[];
  createdAt: string;
  updatedAt: string;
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

// ─── Helpers ─────────────────────────────────────────────────────────────────

function generateUUID(): string {
  if (typeof crypto !== "undefined" && crypto.randomUUID) {
    return crypto.randomUUID();
  }
  return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    return (c === "x" ? r : (r & 0x3) | 0x8).toString(16);
  });
}

function getOrCreateDeviceId(): string {
  try {
    const stored = localStorage.getItem("pf_device_id");
    if (stored && stored.length > 8) return stored;
    const newId = generateUUID();
    localStorage.setItem("pf_device_id", newId);
    return newId;
  } catch {
    return generateUUID();
  }
}

function formatRelativeTime(date: string): string {
  const d = new Date(date);
  const now = new Date();
  const diffMs = now.getTime() - d.getTime();
  const diffMins = Math.floor(diffMs / 60000);
  if (diffMins < 1) return "Just now";
  if (diffMins < 60) return `${diffMins}m ago`;
  const diffHours = Math.floor(diffMins / 60);
  if (diffHours < 24) return `${diffHours}h ago`;
  const diffDays = Math.floor(diffHours / 24);
  if (diffDays < 7) return `${diffDays}d ago`;
  return d.toLocaleDateString("en-IN", { day: "numeric", month: "short" });
}

function extractFirstMsgTitle(text: string): string {
  const cleaned = text
    .replace(/<[^>]*>/g, "")
    .replace(/[^\w\s₹,.-]/gi, " ")
    .replace(/\b(hi|hii|hello|hey|please|can you|tell me|i want|need)\b/gi, "")
    .replace(/\s+/g, " ")
    .trim();
  if (!cleaned) return "Celebration Consultation";
  const words = cleaned.split(" ").slice(0, 5).join(" ");
  return words.charAt(0).toUpperCase() + words.slice(1);
}

// ─── Constants ───────────────────────────────────────────────────────────────

const welcomeMessage: ChatMessage = {
  role: "model",
  text: "Hello! I'm Partyfly's celebration designer. Tell me about the event you're dreaming up — birthday, anniversary, or surprise theme — and your preferred budget or venue area in Kolkata!",
};

const QUICK_PROMPTS = [
  "🎂 Birthday decoration setups",
  "💍 Romantic anniversary surprises",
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

function PlusIcon({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.5}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M12 4.5v15m7.5-7.5h-15" />
    </svg>
  );
}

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

// ─── History Panel ───────────────────────────────────────────────────────────

type HistoryPanelProps = {
  deviceId: string;
  currentSessionId: string;
  onClose: () => void;
  onSelectSession: (sessionId: string, title?: string) => Promise<void>;
  onNewChat: () => void;
};

function HistoryPanel({
  deviceId,
  currentSessionId,
  onClose,
  onSelectSession,
  onNewChat,
}: HistoryPanelProps) {
  const [sessions, setSessions] = useState<HistorySessionMeta[]>([]);
  const [loading, setLoading] = useState(true);
  const [openingSessionId, setOpeningSessionId] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [deleting, setDeleting] = useState<string | null>(null);
  const [deletedIds, setDeletedIds] = useState<Set<string>>(new Set());

  useEffect(() => {
    if (!deviceId) return;
    setLoading(true);
    fetch(`/api/chat/history?deviceId=${encodeURIComponent(deviceId)}&limit=30`)
      .then((r) => r.json())
      .then((data) => {
        setSessions(data.sessions || []);
        setLoading(false);
      })
      .catch(() => {
        setError("Failed to load your chat history.");
        setLoading(false);
      });
  }, [deviceId]);

  const handleOpenChat = async (sessionId: string, title?: string) => {
    setOpeningSessionId(sessionId);
    try {
      await onSelectSession(sessionId, title);
    } finally {
      setOpeningSessionId(null);
    }
  };

  const deleteSession = async (e: React.MouseEvent, sessionId: string) => {
    e.stopPropagation();
    if (!confirm("Delete this conversation from your history?")) return;
    setDeleting(sessionId);
    try {
      const r = await fetch(
        `/api/chat/history?sessionId=${encodeURIComponent(sessionId)}&deviceId=${encodeURIComponent(deviceId)}`,
        { method: "DELETE" }
      );
      if (r.ok) {
        setDeletedIds((prev) => new Set([...prev, sessionId]));
      }
    } catch {
      // silent
    } finally {
      setDeleting(null);
    }
  };

  const visibleSessions = sessions.filter((s) => !deletedIds.has(s.sessionId));

  return (
    <div className="flex flex-col h-full animate-in fade-in duration-200">
      {/* Header */}
      <div
        className="flex items-center justify-between px-4 py-3 border-b shrink-0"
        style={{ borderColor: "var(--pf-border)", background: "var(--pf-surface)" }}
      >
        <button
          type="button"
          onClick={onClose}
          className="flex items-center gap-1.5 text-xs font-semibold rounded-xl px-2.5 py-1.5 transition-colors hover:bg-black/5"
          style={{ color: "var(--pf-text)" }}
        >
          <svg className="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.5}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 19.5L8.25 12l7.5-7.5" />
          </svg>
          Back
        </button>

        <span className="text-sm font-bold" style={{ color: "var(--pf-text)" }}>
          Your Chats
        </span>

        {/* Start new chat button */}
        <button
          type="button"
          onClick={onNewChat}
          className="flex items-center gap-1 text-xs font-bold rounded-xl px-2.5 py-1.5 text-white shadow-sm transition-all hover:opacity-90 active:scale-95"
          style={{
            background:
              "linear-gradient(135deg, var(--pf-gradient-start), var(--pf-gradient-mid))",
          }}
        >
          <PlusIcon className="h-3.5 w-3.5" />
          <span>New Chat</span>
        </button>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-y-auto p-3 space-y-2">
        {loading && (
          <div className="flex flex-col items-center justify-center py-16 gap-3">
            <div className="flex gap-1.5">
              <span className="h-2 w-2 rounded-full bg-pf-accent animate-bounce [animation-delay:-0.3s]" />
              <span className="h-2 w-2 rounded-full bg-pf-accent animate-bounce [animation-delay:-0.15s]" />
              <span className="h-2 w-2 rounded-full bg-pf-accent animate-bounce" />
            </div>
            <p className="text-xs" style={{ color: "var(--pf-text-secondary)" }}>
              Loading your conversations…
            </p>
          </div>
        )}

        {!loading && error && (
          <p className="text-center text-xs text-red-500 py-10">{error}</p>
        )}

        {!loading && !error && visibleSessions.length === 0 && (
          <div className="flex flex-col items-center justify-center py-16 gap-3 text-center px-6">
            <div
              className="h-12 w-12 rounded-2xl flex items-center justify-center opacity-60"
              style={{ background: "var(--pf-surface)", border: "1px solid var(--pf-border)" }}
            >
              <svg className="h-6 w-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5} style={{ color: "var(--pf-text-secondary)" }}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 6v6h4.5m4.5 0a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </div>
            <p className="text-xs font-medium" style={{ color: "var(--pf-text)" }}>
              No previous chats found on this device
            </p>
            <button
              type="button"
              onClick={onNewChat}
              className="mt-2 text-xs font-semibold px-4 py-2 rounded-xl text-white shadow-sm"
              style={{
                background: "linear-gradient(135deg, var(--pf-gradient-start), var(--pf-gradient-mid))",
              }}
            >
              Start a new celebration chat
            </button>
          </div>
        )}

        {!loading && visibleSessions.map((session) => {
          const isCurrent = session.sessionId === currentSessionId;
          const isOpening = openingSessionId === session.sessionId;
          const displayTitle =
            session.title ||
            (session.messages?.[0]?.text
              ? extractFirstMsgTitle(session.messages[0].text)
              : "Celebration Consultation");
          const lastMsg = session.messages?.[session.messages.length - 1]?.text || "";

          return (
            <div
              key={session.sessionId}
              onClick={() => handleOpenChat(session.sessionId, displayTitle)}
              className="group relative rounded-2xl border p-3.5 transition-all duration-200 cursor-pointer hover:shadow-md hover:-translate-y-0.5 active:scale-[0.99]"
              style={{
                borderColor: isCurrent ? "var(--pf-accent)" : "var(--pf-border)",
                background: isCurrent ? "rgba(var(--pf-accent-rgb, 194, 24, 91), 0.04)" : "var(--pf-surface)",
              }}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0 flex-1">
                  {/* Title & Tags */}
                  <div className="flex items-center gap-2 mb-1 flex-wrap">
                    <p
                      className="text-xs font-bold truncate group-hover:text-pf-accent transition-colors"
                      style={{ color: "var(--pf-text)" }}
                    >
                      {displayTitle}
                    </p>
                    {isCurrent && (
                      <span className="text-[9px] font-bold text-emerald-500 bg-emerald-500/10 px-2 py-0.5 rounded-full border border-emerald-500/20">
                        ACTIVE NOW
                      </span>
                    )}
                  </div>

                  {/* Snippet */}
                  {lastMsg && (
                    <p
                      className="text-[11px] line-clamp-1 opacity-75 font-normal"
                      style={{ color: "var(--pf-text-secondary)" }}
                    >
                      {lastMsg}
                    </p>
                  )}

                  {/* Metadata */}
                  <div className="mt-2 flex items-center gap-2 text-[10px]" style={{ color: "var(--pf-text-secondary)" }}>
                    <span>{formatRelativeTime(session.updatedAt || session.createdAt)}</span>
                    <span>•</span>
                    <span className="font-semibold text-pf-accent group-hover:underline">
                      {isOpening ? "Opening…" : "Tap to continue chat →"}
                    </span>
                  </div>
                </div>

                {/* Delete button */}
                <button
                  type="button"
                  onClick={(e) => deleteSession(e, session.sessionId)}
                  disabled={deleting === session.sessionId}
                  className="shrink-0 p-2 rounded-xl transition-all hover:bg-red-500/10 hover:text-red-500 active:scale-95 disabled:opacity-30"
                  style={{ color: "var(--pf-text-secondary)" }}
                  title="Remove from your history"
                  aria-label="Delete chat"
                >
                  <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M14.74 9l-.346 9m-4.788 0L9.26 9m9.968-3.21c.342.052.682.107 1.022.166m-1.022-.165L18.16 19.673a2.25 2.25 0 01-2.244 2.077H8.084a2.25 2.25 0 01-2.244-2.077L4.772 5.79m14.456 0a48.108 48.108 0 00-3.478-.397m-12 .562c.34-.059.68-.114 1.022-.165m0 0a48.11 48.11 0 013.478-.397m7.5 0v-.916c0-1.18-.91-2.164-2.09-2.201a51.964 51.964 0 00-3.32 0c-1.18.037-2.09 1.022-2.09 2.201v.916m7.5 0a48.667 48.667 0 00-7.5 0" />
                  </svg>
                </button>
              </div>
            </div>
          );
        })}
      </div>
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
  const [showHistory, setShowHistory] = useState(false);
  const [deviceId, setDeviceId] = useState("");
  const [sessionId, setSessionId] = useState("");
  const [chatTitle, setChatTitle] = useState("");
  const endRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // Initialize device ID & session ID on mount
  useEffect(() => {
    setDeviceId(getOrCreateDeviceId());
    setSessionId(generateUUID());
  }, []);

  // Broadcast open/close state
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

  // Escape key to close
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && open) setOpen(false);
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [open]);

  // Auto-scroll
  useEffect(() => {
    if (!open) return;
    const scrollTimer = setTimeout(() => {
      endRef.current?.scrollIntoView({ behavior: "smooth" });
    }, 60);
    const focusTimer = setTimeout(() => {
      if (!showHistory) inputRef.current?.focus();
    }, 320);
    return () => {
      clearTimeout(scrollTimer);
      clearTimeout(focusTimer);
    };
  }, [open, messages, loading, showHistory]);

  // ── Restore a Previous Chat Session & Continue In It ───────────────────────

  const handleSelectSession = async (restoredSessionId: string, restoredTitle?: string) => {
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/chat/history", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sessionId: restoredSessionId, deviceId }),
      });
      const data = await res.json();
      if (data.session && Array.isArray(data.session.messages) && data.session.messages.length > 0) {
        setMessages(
          data.session.messages.map((m: any) => ({
            role: m.role,
            text: m.text,
            services: m.services,
          }))
        );
        setSessionId(restoredSessionId);
        setChatTitle(data.session.title || restoredTitle || "");
        setShowHistory(false);
        setTimeout(() => inputRef.current?.focus(), 150);
      }
    } catch {
      setError("Unable to load the requested conversation.");
    } finally {
      setLoading(false);
    }
  };

  const handleStartNewChat = () => {
    setSessionId(generateUUID());
    setChatTitle("");
    setMessages([welcomeMessage]);
    setShowHistory(false);
    setError("");
    setTimeout(() => inputRef.current?.focus(), 150);
  };

  // ── Send Logic ─────────────────────────────────────────────────────────────

  const executeSend = useCallback(
    async (rawText: string) => {
      const text = rawText.trim();
      if (!text || loading) return;

      // Client-side validation mirrors the route's lower bound.
      if (text.length < 1) {
        setError("Please enter a message.");
        return;
      }

      // If this is the start of the chat, immediately derive a chat title from the user's first query
      if (!chatTitle) {
        setChatTitle(extractFirstMsgTitle(text));
      }

      setInput("");
      setError("");
      setMessages((prev) => [
        ...prev,
        { role: "user", text },
        { role: "model", text: "" },
      ]);
      setLoading(true);

      try {
        const response = await fetch("/api/chat", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            message: text,
            sessionId,
            deviceId,
          }),
        });

        if (!response.ok) {
          const data = await response.json();
          throw new Error(data.error || "Unable to send message.");
        }

        const contentType = response.headers.get("content-type") || "";
        if (contentType.includes("text/event-stream") && response.body) {
          const reader = response.body.getReader();
          const decoder = new TextDecoder();
          let buffer = "";
          let streamedText = "";
          let streamCompleted = false;

          const applyEvent = (eventName: string, data: unknown) => {
            if (eventName === "delta") {
              const delta = (data as { text?: string }).text || "";
              streamedText += delta;
              setMessages((prev) =>
                prev.map((message, index) =>
                  index === prev.length - 1
                    ? { ...message, role: "model", text: streamedText }
                    : message
                )
              );
            }

            if (eventName === "replace") {
              const replacement = (data as { text?: string }).text || "";
              streamedText = replacement;
              setMessages((prev) =>
                prev.map((message, index) =>
                  index === prev.length - 1
                    ? { ...message, role: "model", text: replacement }
                    : message
                )
              );
            }

            if (eventName === "error") {
              const errorData = data as { message?: string };
              setError(errorData.message || "Unable to complete the assistant response.");
            }

            if (eventName === "done") {
              streamCompleted = true;
              const dataRecord = data as {
                message?: string;
                services?: ServiceCard[];
                sessionId?: string;
                title?: string;
              };
              if (dataRecord.sessionId) setSessionId(dataRecord.sessionId);
              if (dataRecord.title && !chatTitle) setChatTitle(dataRecord.title);
              setMessages((prev) =>
                prev.map((message, index) =>
                  index === prev.length - 1
                    ? {
                        ...message,
                        role: "model",
                        text: dataRecord.message || streamedText,
                        services: dataRecord.services,
                      }
                    : message
                )
              );
              setLoading(false);
            }
          };

          while (true) {
            const { done, value } = await reader.read();
            if (done) break;
            buffer += decoder.decode(value, { stream: true });

            const events = buffer.split(/\r?\n\r?\n/);
            buffer = events.pop() || "";
            for (const eventBlock of events) {
              let eventName = "message";
              let payload = "";
              for (const line of eventBlock.split(/\r?\n/)) {
                if (line.startsWith("event: ")) eventName = line.slice(7);
                if (line.startsWith("data: ")) payload = line.slice(6);
              }
              if (!payload) continue;
              try {
                applyEvent(eventName, JSON.parse(payload));
              } catch {
                // Ignore incomplete events and continue reading.
              }
            }
          }
          buffer += decoder.decode();
          if (buffer.trim()) {
            let eventName = "message";
            let payload = "";
            for (const line of buffer.split(/\r?\n/)) {
              if (line.startsWith("event: ")) eventName = line.slice(7);
              if (line.startsWith("data: ")) payload = line.slice(6);
            }
            if (payload) {
              try {
                applyEvent(eventName, JSON.parse(payload));
              } catch {
                // Ignore malformed terminal data.
              }
            }
          }
          if (!streamCompleted && streamedText.length === 0) {
            throw new Error("The assistant ended the response unexpectedly.");
          }
        } else {
          const data = await response.json();
          if (data.sessionId) setSessionId(data.sessionId);
          if (data.title && !chatTitle) setChatTitle(data.title);
          setMessages((prev) =>
            prev.map((message, index) =>
              index === prev.length - 1
                ? { role: "model", text: data.message, services: data.services }
                : message
            )
          );
        }
      } catch (err) {
        setMessages((prev) =>
          prev.filter(
            (message, index) =>
              !(index === prev.length - 1 &&
                message.role === "model" &&
                message.text === "")
          )
        );
        setError(err instanceof Error ? err.message : "Unable to send message.");
      } finally {
        setLoading(false);
      }
    },
    [loading, messages, sessionId, deviceId, chatTitle]
  );

  function handleFormSubmit(e: FormEvent) {
    e.preventDefault();
    executeSend(input);
  }

  const unreadCount = !open && messages.length > 1 ? messages.length - 1 : 0;
  const charsLeft = 500 - input.length;
  const showCharCount = input.length > 400;

  // ── Render ─────────────────────────────────────────────────────────────────

  return (
    <>
      {/* Mobile Backdrop */}
      {open && (
        <div
          className="fixed inset-0 z-[75] bg-black/50 backdrop-blur-sm md:hidden animate-in fade-in duration-200"
          onClick={() => setOpen(false)}
          aria-hidden="true"
        />
      )}

      {/* Chat Panel */}
      {open && (
        <section
          role="dialog"
          aria-label="Partyfly AI assistant"
          aria-modal="true"
          className={[
            "fixed inset-x-0 bottom-0 z-[80]",
            "flex flex-col overflow-hidden",
            "h-[90dvh] max-h-[920px]",
            "rounded-t-[28px] border-t",
            "md:bottom-6 md:right-6 md:left-auto md:inset-x-auto",
            "md:h-[min(680px,calc(100vh-4rem))] md:w-[440px]",
            "md:rounded-[24px] md:border",
            "animate-in slide-in-from-bottom duration-300",
            "transition-shadow",
          ].join(" ")}
          style={{
            background: "var(--pf-bg)",
            borderColor: "var(--pf-border)",
            boxShadow:
              "0 -6px 32px rgba(0,0,0,0.16), 0 -1px 0 rgba(255,255,255,0.06), 0 24px 64px rgba(0,0,0,0.22)",
          }}
        >
          {/* Mobile Handle Bar */}
          <div
            className="flex justify-center pt-3 pb-1 md:hidden shrink-0"
            style={{
              background:
                "linear-gradient(to right, var(--pf-gradient-start), var(--pf-gradient-mid))",
            }}
          >
            <span className="h-1 w-9 rounded-full bg-white/35" />
          </div>

          {/* Header */}
          <header
            className="relative flex shrink-0 items-center gap-3 px-4 py-3 text-white overflow-hidden"
            style={{
              background:
                "linear-gradient(130deg, var(--pf-gradient-start) 0%, var(--pf-gradient-mid) 55%, color-mix(in srgb, var(--pf-accent) 80%, #000) 100%)",
            }}
          >
            <div className="pointer-events-none absolute -right-10 -top-10 h-36 w-36 rounded-full bg-white/[0.06]" />
            <div className="pointer-events-none absolute right-4 -bottom-6 h-20 w-20 rounded-full bg-white/[0.04]" />

            {/* Avatar */}
            <div className="relative shrink-0 flex h-10 w-10 items-center justify-center rounded-[14px] bg-white/15 backdrop-blur-sm border border-white/25 shadow-sm">
              <SparkleIcon className="h-5 w-5 text-white" />
              <span className="absolute -bottom-1 -right-1 flex h-3 w-3">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-60 [animation-duration:2.2s]" />
                <span className="relative flex h-3 w-3 rounded-full bg-emerald-400 border-2 border-white/80" />
              </span>
            </div>

            {/* Title & Chat Name */}
            <div className="min-w-0 flex-1">
              <p className="text-[14px] font-bold leading-tight tracking-tight truncate">
                {chatTitle || "Partyfly Assistant"}
              </p>
              <p className="mt-0.5 text-[11px] text-white/70 leading-none">
                Celebration Decor · Kolkata
              </p>
            </div>

            {/* Action buttons */}
            <div className="flex items-center gap-1.5 shrink-0">
              {/* New chat button */}
              {!showHistory && (
                <button
                  type="button"
                  onClick={handleStartNewChat}
                  aria-label="Start new chat"
                  title="Start a new chat"
                  className="flex items-center justify-center rounded-xl bg-white/15 hover:bg-white/25 p-2 transition-all active:scale-95 border border-white/20 backdrop-blur-sm"
                >
                  <PlusIcon className="h-4 w-4 text-white" />
                </button>
              )}

              {/* History button */}
              <button
                type="button"
                onClick={() => setShowHistory((v) => !v)}
                aria-label={showHistory ? "Back to chat" : "View chat history"}
                title="Your chat history"
                className={`flex items-center justify-center rounded-xl p-2 transition-all active:scale-95 border border-white/20 backdrop-blur-sm ${
                  showHistory ? "bg-white/35 font-bold" : "bg-white/15 hover:bg-white/25"
                }`}
              >
                <svg className="h-4 w-4 text-white" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M12 6v6h4.5m4.5 0a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
              </button>

              {/* Minimise button */}
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Hide assistant"
                title="Minimise — conversation is kept"
                className="flex items-center gap-1 rounded-xl bg-white/15 hover:bg-white/25 px-2.5 py-1.5 text-[11px] font-semibold text-white transition-all active:scale-95 border border-white/20 backdrop-blur-sm"
              >
                <svg className="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.5}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 8.25l-7.5 7.5-7.5-7.5" />
                </svg>
                <span className="hidden sm:inline">Minimise</span>
              </button>
            </div>
          </header>

          {/* Body: either history panel or interactive messages */}
          {showHistory ? (
            <div className="flex-1 overflow-hidden">
              <HistoryPanel
                deviceId={deviceId}
                currentSessionId={sessionId}
                onClose={() => setShowHistory(false)}
                onSelectSession={handleSelectSession}
                onNewChat={handleStartNewChat}
              />
            </div>
          ) : (
            <>
              {/* Messages Area */}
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
                      {!isUser && <BotAvatar />}
                      <div className={`min-w-0 ${isUser ? "max-w-[82%]" : "max-w-[88%]"}`}>
                        <div
                          className={`text-sm leading-relaxed px-4 py-3 break-words [overflow-wrap:anywhere] ${
                            isUser
                              ? "rounded-2xl rounded-br-[4px] text-white shadow-sm"
                              : "rounded-2xl rounded-bl-[4px] shadow-sm"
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

                        {/* Service Cards */}
                        {message.services && message.services.length > 0 && (
                          <div className="mt-2.5 space-y-2">
                            {message.services.map((service) => (
                              <a
                                key={service.url}
                                href={service.url}
                                className="group flex flex-col rounded-2xl border p-3.5 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-lg"
                                style={{
                                  borderLeftWidth: "3px",
                                  borderLeftColor: "var(--pf-accent)",
                                  borderTopColor: "var(--pf-border)",
                                  borderRightColor: "var(--pf-border)",
                                  borderBottomColor: "var(--pf-border)",
                                  background: "var(--pf-surface)",
                                }}
                              >
                                <div className="flex items-start justify-between gap-2">
                                  <span
                                    className="flex-1 min-w-0 text-xs font-semibold leading-snug group-hover:text-pf-accent transition-colors duration-150"
                                    style={{ color: "var(--pf-text)" }}
                                  >
                                    {service.title}
                                  </span>
                                  <div className="shrink-0 text-right">
                                    <span className="text-sm font-bold text-pf-accent">
                                      ₹{service.price.toLocaleString("en-IN")}
                                    </span>
                                    {service.originalPrice && service.originalPrice > service.price && (
                                      <span
                                        className="block text-[10px] font-normal line-through"
                                        style={{ color: "var(--pf-text-secondary)" }}
                                      >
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
                                <div
                                  className="mt-2 flex items-center justify-between"
                                  style={{ color: "var(--pf-text-secondary)" }}
                                >
                                  <span className="text-[11px]">📍 {service.location || "Kolkata"}</span>
                                  <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-pf-accent">
                                    View package
                                    <svg
                                      className="h-3 w-3 group-hover:translate-x-0.5 transition-transform duration-150"
                                      viewBox="0 0 24 24"
                                      fill="none"
                                      stroke="currentColor"
                                      strokeWidth={2.5}
                                    >
                                      <path strokeLinecap="round" strokeLinejoin="round" d="M13.5 4.5L21 12m0 0l-7.5 7.5M21 12H3" />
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

                {/* Quick Suggestion Chips */}
                {messages.length <= 1 && !loading && (
                  <div className="mt-3 animate-in fade-in duration-300 [animation-delay:150ms]">
                    <p
                      className="mb-2.5 px-1 text-[11px] font-medium"
                      style={{ color: "var(--pf-text-secondary)" }}
                    >
                      Ideas to start with…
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

                {/* Typing Indicator */}
                {loading && messages[messages.length - 1]?.text === "" && (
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

              {/* Error Banner */}
              {error && (
                <div
                  className="mx-4 mb-2 flex items-center gap-2 rounded-xl px-3 py-2.5 text-xs font-medium border animate-in fade-in duration-150"
                  style={{
                    color: "rgb(220 38 38)",
                    background: "rgba(220, 38, 38, 0.06)",
                    borderColor: "rgba(220, 38, 38, 0.15)",
                  }}
                >
                  <svg className="h-3.5 w-3.5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.5}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m9-.75a9 9 0 11-18 0 9 9 0 0118 0zm-9 3.75h.008v.008H12v-.008z" />
                  </svg>
                  <span>{error}</span>
                </div>
              )}

              {/* Input Form */}
              <form
                onSubmit={handleFormSubmit}
                className="shrink-0 flex items-center gap-2 border-t px-3 py-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] md:pb-3"
                style={{
                  borderColor: "var(--pf-border)",
                  background: "var(--pf-surface)",
                }}
              >
                <div className="relative min-w-0 flex-1">
                  <input
                    ref={inputRef}
                    value={input}
                    onChange={(e) => { setInput(e.target.value); if (error) setError(""); }}
                    maxLength={500}
                    placeholder="Ask about themes, budget, decor…"
                    className="w-full rounded-2xl border bg-transparent py-2.5 text-sm outline-none transition-colors focus:border-pf-accent"
                    style={{
                      paddingLeft: "1rem",
                      paddingRight: showCharCount ? "2.75rem" : "1rem",
                      borderColor: "var(--pf-border)",
                      color: "var(--pf-text)",
                    }}
                    aria-label="Message Partyfly assistant"
                  />
                  {showCharCount && (
                    <span
                      className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-[10px] font-mono tabular-nums transition-colors"
                      style={{ color: charsLeft <= 20 ? "rgb(239 68 68)" : "var(--pf-text-secondary)" }}
                    >
                      {charsLeft}
                    </span>
                  )}
                </div>

                <button
                  type="submit"
                  disabled={loading || !input.trim() || input.trim().length < 3}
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
            </>
          )}
        </section>
      )}

      {/* Desktop FAB */}
      {!open && (
        <div className="group fixed bottom-[92px] right-6 sm:bottom-[104px] sm:right-8 z-50 hidden md:flex items-center justify-center">
          <span
            className="pointer-events-none absolute right-full mr-3 hidden whitespace-nowrap rounded-xl px-3 py-1.5 text-xs font-semibold text-white shadow-xl backdrop-blur-md border border-white/10 animate-in fade-in duration-150 md:group-hover:block"
            style={{ background: "rgba(17, 24, 39, 0.92)" }}
          >
            PartyFly AI Chat
          </span>

          <button
            type="button"
            onClick={() => setOpen(true)}
            aria-label="Open Partyfly assistant"
            aria-expanded={false}
            className="relative flex h-13 w-13 sm:h-14 sm:w-14 items-center justify-center rounded-2xl text-white transition-all duration-300 hover:-translate-y-0.5 hover:scale-105 active:scale-95 ring-2 ring-white/85 dark:ring-black/30"
            style={{
              background:
                "linear-gradient(135deg, var(--pf-gradient-start), var(--pf-gradient-mid))",
              boxShadow:
                "0 10px 24px var(--pf-accent-glow), 0 4px 12px rgba(0,0,0,0.12)",
            }}
          >
            <span className="absolute -top-1 -right-1 flex h-3 w-3">
              <span className="relative inline-flex rounded-full h-3 w-3 bg-emerald-400 border-2 border-white" />
            </span>

            {unreadCount > 0 && (
              <span className="absolute -top-2 -left-1.5 flex h-5 w-5 items-center justify-center rounded-full bg-gray-900 border-2 border-white text-[9px] font-bold text-white shadow-sm">
                {Math.min(unreadCount, 9)}
              </span>
            )}

            <svg className="relative z-10 h-6 w-6 sm:h-7 sm:w-7" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.9}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M7.5 17.25L4 20l.85-3.95A8.25 8.25 0 1 1 20.25 12c0 4.556-3.694 8.25-8.25 8.25-1.63 0-3.15-.472-4.43-1.288" />
              <path strokeLinecap="round" strokeLinejoin="round" d="M8.5 11.25h7M8.5 14.25h4.25" />
            </svg>
          </button>
        </div>
      )}
    </>
  );
}
