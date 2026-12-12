import { apiPost } from "./api";
import { getScreenPermission } from "./permissions";
import {
  findModuleByRoute,
  getLocalAssistantReply,
  searchKnowledgeBase
} from "../data/bionovaKnowledgeBase";

/**
 * Sends a user prompt to the Spring Boot Gemini proxy (/api/ai/chat) with
 * grounded BIONOVA module context & RBAC role. Falls back seamlessly to the
 * local curated knowledge base if the backend endpoint is unavailable.
 */
const LANGUAGE_NAMES = {
  en: "English",
  hi: "Hindi",
  te: "Telugu"
};

export async function askBioNovaAssistant({
  message,
  pathname = "/",
  userRole = "user",
  language = "en",
  history = []
}) {
  const canViewScreen = (screenCode) => {
    if (!screenCode) return true;
    return getScreenPermission(screenCode).canView;
  };

  const currentMod = findModuleByRoute(pathname);
  const relevantDocs = searchKnowledgeBase(message, pathname).map(doc => ({
    id: doc.id,
    title: doc.title,
    route: doc.route,
    summary: doc.summary,
    prerequisites: doc.prerequisites,
    steps: doc.steps,
    tips: doc.tips
  }));

  try {
    const payload = {
      message,
      currentRoute: pathname,
      currentModule: currentMod ? currentMod.title : "Dashboard",
      userRole,
      language,
      languageName: LANGUAGE_NAMES[language] || "English",
      history: history.slice(-6).map(m => ({ role: m.role, text: m.text })),
      relevantDocs
    };

    const data = await apiPost("/api/ai/chat", payload);
    if (data && (data.reply || data.text || data.message)) {
      const rawActions = Array.isArray(data.actions) ? data.actions : [];
      const fallbackActions = relevantDocs
        .map(d => {
          const full = searchKnowledgeBase(d.title, pathname)[0];
          return full
            ? { label: `Go to ${full.title}`, route: full.route, screenCode: full.screenCode }
            : null;
        })
        .filter(Boolean);

      const actions = (rawActions.length ? rawActions : fallbackActions).filter(a =>
        canViewScreen(a.screenCode)
      );

      return {
        text: data.reply || data.text || data.message,
        actions,
        source: "gemini-backend"
      };
    }
  } catch (err) {
    // Graceful fallback when /api/ai/chat is not yet deployed or offline
    console.info("[BioNova AI] Using local knowledge base fallback:", err?.message || err);
  }

  return getLocalAssistantReply(message, { pathname, canViewScreen, language });
}
