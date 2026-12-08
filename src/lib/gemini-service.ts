/**
 * Public facade re-exporting all modular Gemini AI engines and deterministic fallbacks.
 */
export { probeGeminiHealth, sanitizeErrorReason } from "./ai/gemini-client.ts";
export {
  buildFallbackStrategy,
  generateContextAwareStrategy,
} from "./ai/strategy-ai.ts";
export {
  buildFallbackCritique,
  critiqueAndRewriteCopy,
  type CritiqueBreakdown,
  type CritiqueResult,
} from "./ai/critique-ai.ts";
export {
  answerFounderQuestion,
  buildFallbackChatReply,
  generateSurvivalAiSummary,
  type ChatReply,
} from "./ai/chat-and-survival-ai.ts";
