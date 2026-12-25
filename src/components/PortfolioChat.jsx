import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion as Motion } from "motion/react";
import { resume } from "../data.js";
import { localFallbackReply } from "../lib/portfolio-assistant.js";

const WELCOME_MESSAGE = {
  id: "welcome",
  role: "assistant",
  content:
    "Hi! I'm **Felda's AI Assistant**. Ask me anything about his AI/LLM projects, internships, tech stack, or how to get in touch — in English or Bahasa Indonesia.",
};

const STARTER_PROMPTS = [
  "What are Felda's top AI projects?",
  "Ceritakan pengalaman magang di AAM & Komdigi",
  "Tech stack & skills apa saja?",
  "How can I contact or hire Felda?",
];

function renderInline(text, keyPrefix) {
  const tokenRe = /(\[[^\]]+\]\(https?:\/\/[^\s)]+\)|\*\*[^*]+\*\*|\*[^*]+\*|https?:\/\/[^\s)]+|[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,})/g;
  const parts = [];
  let lastIndex = 0;
  let match;
  let idx = 0;

  while ((match = tokenRe.exec(text)) !== null) {
    if (match.index > lastIndex) {
      parts.push(text.slice(lastIndex, match.index));
    }
    const token = match[0];
    const key = `${keyPrefix}-${idx++}`;

    if (token.startsWith("[") && token.endsWith(")")) {
      const mdLink = token.match(/^\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)$/);
      if (mdLink) {
        parts.push(
          <a
            key={key}
            href={mdLink[2]}
            target="_blank"
            rel="noreferrer"
            style={{
              color: "var(--blue)",
              textDecoration: "underline",
              textUnderlineOffset: 3,
              wordBreak: "break-word",
            }}
          >
            {mdLink[1]}
          </a>
        );
      } else {
        parts.push(token);
      }
    } else if (token.startsWith("**") && token.endsWith("**")) {
      parts.push(
        <strong key={key} style={{ color: "var(--fg)", fontWeight: 600 }}>
          {token.slice(2, -2)}
        </strong>
      );
    } else if (token.startsWith("*") && token.endsWith("*")) {
      parts.push(<em key={key}>{token.slice(1, -1)}</em>);
    } else if (token.startsWith("http")) {
      const cleanUrl = token.replace(/[.,;!?]+$/, "");
      const trailing = token.slice(cleanUrl.length);
      parts.push(
        <span key={key}>
          <a
            href={cleanUrl}
            target="_blank"
            rel="noreferrer"
            style={{
              color: "var(--blue)",
              textDecoration: "underline",
              textUnderlineOffset: 3,
              wordBreak: "break-all",
            }}
          >
            {cleanUrl.replace(/^https?:\/\//, "")}
          </a>
          {trailing}
        </span>
      );
    } else {
      parts.push(
        <a
          key={key}
          href={`mailto:${token}`}
          style={{
            color: "var(--blue)",
            textDecoration: "underline",
            textUnderlineOffset: 3,
          }}
        >
          {token}
        </a>
      );
    }

    lastIndex = tokenRe.lastIndex;
  }

  if (lastIndex < text.length) {
    parts.push(text.slice(lastIndex));
  }

  return parts;
}

function MessageText({ content, isUser }) {
  if (isUser) {
    return <span style={{ whiteSpace: "pre-wrap" }}>{content}</span>;
  }

  const lines = String(content || "").split("\n");
  const blocks = [];
  let currentList = [];

  const flushList = (key) => {
    if (currentList.length === 0) return;
    blocks.push(
      <ul
        key={`list-${key}`}
        style={{
          margin: "6px 0",
          paddingLeft: 18,
          listStyle: "disc",
          display: "flex",
          flexDirection: "column",
          gap: 4,
        }}
      >
        {currentList.map((item, i) => (
          <li key={i}>{renderInline(item, `li-${key}-${i}`)}</li>
        ))}
      </ul>
    );
    currentList = [];
  };

  lines.forEach((rawLine, i) => {
    const line = rawLine.trim();
    const bulletMatch = line.match(/^[-*•]\s+(.*)$/);
    if (bulletMatch) {
      currentList.push(bulletMatch[1]);
      return;
    }
    flushList(i);
    if (!line) {
      blocks.push(<div key={`sp-${i}`} style={{ height: 6 }} />);
      return;
    }
    blocks.push(
      <p key={`p-${i}`} style={{ margin: 0 }}>
        {renderInline(line, `p-${i}`)}
      </p>
    );
  });
  flushList("end");

  return <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>{blocks}</div>;
}

export default function PortfolioChat() {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState([WELCOME_MESSAGE]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [mode, setMode] = useState("gemini");

  const listRef = useRef(null);
  const inputRef = useRef(null);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e) => {
      if (e.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const el = listRef.current;
    if (el) {
      el.scrollTo({ top: el.scrollHeight, behavior: "smooth" });
    }
  }, [messages, loading, open]);

  useEffect(() => {
    if (open && window.innerWidth > 640) {
      const id = setTimeout(() => inputRef.current?.focus(), 160);
      return () => clearTimeout(id);
    }
  }, [open]);

  const sendMessage = async (rawText) => {
    const text = String(rawText ?? input).trim();
    if (!text || loading) return;

    const userMsg = { id: `u-${Date.now()}`, role: "user", content: text };
    const nextMessages = [...messages, userMsg];
    setMessages(nextMessages);
    setInput("");
    setLoading(true);

    try {
      const payloadMessages = nextMessages
        .filter((m) => m.id !== "welcome")
        .slice(-8)
        .map(({ role, content }) => ({ role, content }));

      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: payloadMessages }),
      });

      if (!res.ok) {
        if (res.status === 429) {
          const data = await res.json().catch(() => ({}));
          setMessages((prev) => [
            ...prev,
            {
              id: `a-${Date.now()}`,
              role: "assistant",
              content:
                data.error ||
                "Too many messages right now. Please wait a minute and try again.",
            },
          ]);
          return;
        }
        throw new Error(`HTTP ${res.status}`);
      }

      const data = await res.json();
      if (data?.mode === "local" || data?.mode === "gemini") {
        setMode(data.mode);
      }

      setMessages((prev) => [
        ...prev,
        {
          id: `a-${Date.now()}`,
          role: "assistant",
          content: data?.reply || localFallbackReply(text, resume),
        },
      ]);
    } catch {
      setMode("local");
      setMessages((prev) => [
        ...prev,
        {
          id: `a-${Date.now()}`,
          role: "assistant",
          content: localFallbackReply(text, resume),
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    sendMessage();
  };

  const handleReset = () => {
    setMessages([WELCOME_MESSAGE]);
    setInput("");
  };

  const showStarters = messages.length === 1 && !loading;

  return (
    <>
      <AnimatePresence>
        {open && (
          <Motion.aside
            role="dialog"
            aria-label="Felda AI Portfolio Assistant"
            className="chat-panel"
            initial={{ opacity: 0, y: 18, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 14, scale: 0.96 }}
            transition={{ type: "spring", stiffness: 280, damping: 26 }}
          >
            {/* Header */}
            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                gap: 10,
                padding: "14px 16px",
                borderBottom: "1px solid var(--border)",
                flexShrink: 0,
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: 10, minWidth: 0 }}>
                <div
                  style={{
                    position: "relative",
                    width: 34,
                    height: 34,
                    borderRadius: 11,
                    background: "linear-gradient(135deg, var(--btn-start), var(--btn-end))",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    flexShrink: 0,
                    boxShadow: "0 4px 14px -2px rgba(79,70,229,.45)",
                  }}
                >
                  <span
                    className="material-symbols-outlined"
                    style={{ fontSize: 18, color: "#fff" }}
                  >
                    auto_awesome
                  </span>
                  <span
                    aria-hidden="true"
                    style={{
                      position: "absolute",
                      right: -2,
                      bottom: -2,
                      width: 10,
                      height: 10,
                      borderRadius: "50%",
                      background: "#22C55E",
                      border: "2px solid var(--surf)",
                    }}
                  />
                </div>
                <div style={{ minWidth: 0 }}>
                  <p
                    style={{
                      fontFamily: "'Geist', 'Inter', sans-serif",
                      fontWeight: 700,
                      fontSize: 14,
                      color: "var(--fg)",
                      lineHeight: 1.2,
                      whiteSpace: "nowrap",
                      overflow: "hidden",
                      textOverflow: "ellipsis",
                    }}
                  >
                    Ask Felda AI
                  </p>
                  <p
                    className="mono"
                    style={{
                      fontSize: 10,
                      letterSpacing: ".08em",
                      textTransform: "uppercase",
                      color: "var(--muted)",
                      marginTop: 2,
                    }}
                  >
                    {mode === "gemini" ? "Gemini · EN / ID" : "Quick Mode · EN / ID"}
                  </p>
                </div>
              </div>

              <div style={{ display: "flex", alignItems: "center", gap: 4 }}>
                {messages.length > 1 && (
                  <button
                    type="button"
                    onClick={handleReset}
                    aria-label="Reset conversation"
                    title="Reset chat"
                    className="chat-icon-btn"
                  >
                    <span className="material-symbols-outlined" style={{ fontSize: 18 }}>
                      refresh
                    </span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  aria-label="Close chat"
                  title="Close (Esc)"
                  className="chat-icon-btn"
                >
                  <span className="material-symbols-outlined" style={{ fontSize: 19 }}>
                    close
                  </span>
                </button>
              </div>
            </div>

            {/* Messages */}
            <div
              ref={listRef}
              style={{
                flex: 1,
                overflowY: "auto",
                padding: "14px 14px 10px",
                display: "flex",
                flexDirection: "column",
                gap: 10,
              }}
            >
              {messages.map((m) => {
                const isUser = m.role === "user";
                return (
                  <div
                    key={m.id}
                    style={{
                      display: "flex",
                      justifyContent: isUser ? "flex-end" : "flex-start",
                    }}
                  >
                    <div
                      className={isUser ? "chat-bubble-user" : "chat-bubble-bot"}
                    >
                      <MessageText content={m.content} isUser={isUser} />
                    </div>
                  </div>
                );
              })}

              {showStarters && (
                <div
                  style={{
                    display: "flex",
                    flexWrap: "wrap",
                    gap: 6,
                    marginTop: 4,
                  }}
                >
                  {STARTER_PROMPTS.map((prompt) => (
                    <button
                      key={prompt}
                      type="button"
                      className="chat-starter"
                      onClick={() => sendMessage(prompt)}
                    >
                      {prompt}
                    </button>
                  ))}
                </div>
              )}

              {loading && (
                <div style={{ display: "flex", justifyContent: "flex-start" }}>
                  <div
                    className="chat-bubble-bot"
                    aria-label="Assistant is typing"
                    style={{
                      display: "inline-flex",
                      alignItems: "center",
                      gap: 5,
                      padding: "11px 14px",
                    }}
                  >
                    <span className="chat-dot" style={{ animationDelay: "0ms" }} />
                    <span className="chat-dot" style={{ animationDelay: "160ms" }} />
                    <span className="chat-dot" style={{ animationDelay: "320ms" }} />
                  </div>
                </div>
              )}
            </div>

            {/* Input */}
            <form
              onSubmit={handleSubmit}
              style={{
                padding: "10px 12px 12px",
                borderTop: "1px solid var(--border)",
                flexShrink: 0,
              }}
            >
              <div className="chat-input-wrap">
                <input
                  ref={inputRef}
                  type="text"
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  placeholder="Ask about projects, skills, CV..."
                  maxLength={500}
                  enterKeyHint="send"
                  disabled={loading}
                  aria-label="Chat message"
                  style={{
                    flex: 1,
                    background: "transparent",
                    border: "none",
                    outline: "none",
                    color: "var(--fg)",
                    fontSize: 13.5,
                    minWidth: 0,
                    padding: "8px 4px 8px 10px",
                  }}
                />
                <button
                  type="submit"
                  disabled={loading || !input.trim()}
                  aria-label="Send message"
                  className="chat-send-btn"
                >
                  <span className="material-symbols-outlined" style={{ fontSize: 18 }}>
                    arrow_upward
                  </span>
                </button>
              </div>
              <p
                className="mono"
                style={{
                  fontSize: 10,
                  color: "var(--muted)",
                  textAlign: "center",
                  marginTop: 7,
                  letterSpacing: ".03em",
                }}
              >
                Grounded in {resume.name.split(" ")[0]}&apos;s portfolio data
              </p>
            </form>
          </Motion.aside>
        )}
      </AnimatePresence>

      {/* Floating launcher */}
      <Motion.button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-label={open ? "Close AI assistant" : "Open AI assistant"}
        aria-expanded={open}
        className="chat-fab"
        whileHover={{ scale: 1.04 }}
        whileTap={{ scale: 0.96 }}
      >
        <span
          className="material-symbols-outlined"
          style={{ fontSize: 20, color: "#fff" }}
        >
          {open ? "close" : "auto_awesome"}
        </span>
        {!open && <span className="chat-fab-label mono">Ask AI</span>}
      </Motion.button>
    </>
  );
}
