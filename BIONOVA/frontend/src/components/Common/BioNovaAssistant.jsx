import { useState, useEffect, useRef } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import {
  Sparkles,
  X,
  Send,
  Compass,
  RotateCcw,
  ArrowRight,
  MapPin
} from "lucide-react";
import { askBioNovaAssistant } from "../../utils/aiAssistantApi";
import {
  findModuleByRoute,
  getSuggestedPrompts,
  SUPPORTED_LANGUAGES,
  UI_TRANSLATIONS
} from "../../data/bionovaKnowledgeBase";
import "../../styles/BioNovaAssistant.css";

function renderFormattedText(text) {
  const lines = String(text || "").split("\n");
  return lines.map((line, idx) => {
    if (!line.trim()) {
      return <div key={idx} style={{ height: "6px" }} />;
    }
    const parts = line.split(/(\*\*[^*]+\*\*)/g);
    return (
      <p key={idx} className="bnova-ai-line">
        {parts.map((part, pIdx) => {
          if (part.startsWith("**") && part.endsWith("**")) {
            return <strong key={pIdx}>{part.slice(2, -2)}</strong>;
          }
          return <span key={pIdx}>{part}</span>;
        })}
      </p>
    );
  });
}

const createWelcomeMessage = (lang = "en") => ({
  id: "welcome",
  role: "assistant",
  text: (UI_TRANSLATIONS[lang] || UI_TRANSLATIONS.en).welcome,
  actions: [],
  source: "knowledge-base"
});

const BioNovaAssistant = ({ userRole = "user" }) => {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const [isOpen, setIsOpen] = useState(false);
  const [language, setLanguage] = useState(() => {
    const saved = localStorage.getItem("bionova_ai_lang");
    return saved && UI_TRANSLATIONS[saved] ? saved : "en";
  });
  const [input, setInput] = useState("");
  const [isSending, setIsSending] = useState(false);
  const [messages, setMessages] = useState(() => [
    createWelcomeMessage(localStorage.getItem("bionova_ai_lang") || "en")
  ]);
  const messagesEndRef = useRef(null);

  const t = UI_TRANSLATIONS[language] || UI_TRANSLATIONS.en;
  const currentMod = findModuleByRoute(pathname);
  const suggestedPrompts = getSuggestedPrompts(pathname, language);
  const profileName =
    sessionStorage.getItem("userName") ||
    localStorage.getItem("userName") ||
    sessionStorage.getItem("userDesignation") ||
    "User";

  useEffect(() => {
    if (isOpen && messagesEndRef.current) {
      messagesEndRef.current.scrollIntoView({ behavior: "smooth" });
    }
  }, [messages, isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e) => {
      if (e.key === "Escape") setIsOpen(false);
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen]);

  const handleLanguageChange = (newLang) => {
    setLanguage(newLang);
    localStorage.setItem("bionova_ai_lang", newLang);
    setMessages(prev => {
      if (prev.length === 1 && prev[0].id === "welcome") {
        return [createWelcomeMessage(newLang)];
      }
      return prev;
    });
  };

  const sendMessage = async (textOverride = null) => {
    const query = (textOverride ?? input).trim();
    if (!query || isSending) return;

    const userMsg = {
      id: `u-${Date.now()}`,
      role: "user",
      text: query
    };

    const nextHistory = [...messages, userMsg];
    setMessages(nextHistory);
    if (textOverride === null) setInput("");
    setIsSending(true);

    try {
      const reply = await askBioNovaAssistant({
        message: query,
        pathname,
        userRole,
        language,
        history: nextHistory
      });

      setMessages(prev => [
        ...prev,
        {
          id: `a-${Date.now()}`,
          role: "assistant",
          text: reply.text,
          actions: reply.actions || [],
          source: reply.source
        }
      ]);
    } finally {
      setIsSending(false);
    }
  };

  const handleKeyPress = (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  };

  if (!isOpen) {
    return (
      <button
        type="button"
        className="bnova-ai-launcher"
        onClick={() => setIsOpen(true)}
        aria-label="Open BioNova Guide"
        title="BioNova  Guide"
      >
        <span className="bnova-ai-launcher-dot" />
        <Sparkles size={22} />
      </button>
    );
  }

  return (
    <aside className="bnova-ai-panel" aria-label="BioNova Guide Assistant">
      <div className="bnova-ai-header">
        <div className="bnova-ai-title-wrap">
          <div className="bnova-ai-avatar">
            <Sparkles size={18} />
          </div>
          <div>
            <h3 className="bnova-ai-title">BioNova Guide</h3>
            <p className="bnova-ai-subtitle">
              {profileName}
            </p>
          </div>
        </div>
        <div className="bnova-ai-header-actions">
          <div className="bnova-ai-lang-switch" role="group" aria-label="Select language">
            {SUPPORTED_LANGUAGES.map(lang => (
              <button
                key={lang.code}
                type="button"
                className={`bnova-ai-lang-btn ${language === lang.code ? "active" : ""}`}
                onClick={() => handleLanguageChange(lang.code)}
                title={lang.label}
              >
                {lang.short}
              </button>
            ))}
          </div>
          <button
            type="button"
            className="bnova-ai-icon-btn"
            title="Reset conversation"
            onClick={() => setMessages([createWelcomeMessage(language)])}
          >
            <RotateCcw size={14} />
          </button>
          <button
            type="button"
            className="bnova-ai-icon-btn"
            title="Close guide"
            onClick={() => setIsOpen(false)}
          >
            <X size={16} />
          </button>
        </div>
      </div>

      <div className="bnova-ai-context-bar">
        <span className="bnova-ai-context-pill" title={pathname}>
          <MapPin size={12} />
          <span>{currentMod ? currentMod.title : t.workspace}</span>
        </span>
        <button
          type="button"
          className="bnova-ai-flow-btn"
          onClick={() => sendMessage(t.endToEndPrompt)}
        >
          <Compass size={12} />
          <span>{t.endToEndBtn}</span>
        </button>
      </div>

      <div className="bnova-ai-messages">
        {messages.map(msg => (
          <div key={msg.id} className={`bnova-ai-msg ${msg.role}`}>
            <div className="bnova-ai-bubble">
              {renderFormattedText(msg.text)}
            </div>
            {msg.role === "assistant" && Array.isArray(msg.actions) && msg.actions.length > 0 && (
              <div className="bnova-ai-actions">
                {msg.actions.map((act, idx) => (
                  <button
                    key={`${act.route}-${idx}`}
                    type="button"
                    className="bnova-ai-action-pill"
                    onClick={() => navigate(act.route)}
                  >
                    <span>{act.label}</span>
                    <ArrowRight size={12} />
                  </button>
                ))}
              </div>
            )}
            {msg.role === "assistant" && msg.source === "gemini-backend" && (
              <span className="bnova-ai-source-tag">{t.poweredBy}</span>
            )}
          </div>
        ))}
        {isSending && (
          <div className="bnova-ai-msg assistant">
            <div className="bnova-ai-bubble">{t.thinking}</div>
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      <div className="bnova-ai-suggestions">
        {suggestedPrompts.map((prompt, idx) => (
          <button
            key={idx}
            type="button"
            className="bnova-ai-chip"
            onClick={() => sendMessage(prompt)}
          >
            {prompt}
          </button>
        ))}
      </div>

      <div className="bnova-ai-input-bar">
        <textarea
          rows={1}
          className="bnova-ai-input"
          placeholder={t.placeholder}
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={handleKeyPress}
        />
        <button
          type="button"
          className="bnova-ai-send-btn"
          onClick={() => sendMessage()}
          disabled={!input.trim() || isSending}
          aria-label="Send message"
        >
          <Send size={15} />
        </button>
      </div>
    </aside>
  );
};

export default BioNovaAssistant;
