import { GoogleGenAI } from "@google/genai";

const CHAT_MODEL = "gemini-3.8-flash";
const FALLBACK_CHAT_MODEL = "gemini-3.5-flash-lite";
const VERIFY_MODEL = "gemini-3.5-flash-lite";

const ALLOWED_AUDIO_MIMES = new Set([
  "audio/webm",
  "audio/mp4",
  "audio/ogg",
  "audio/wav",
  "audio/mpeg",
  "audio/mp3",
  "audio/m4a",
  "audio/aac",
  "audio/flac",
  "audio/opus",
]);

const TONE_GUIDANCE = {
  Professional: "Clear, polite, concise, and business-appropriate.",
  Casual: "Relaxed, natural, and conversational without stiff jargon.",
  Friendly: "Warm, encouraging, and approachable.",
  Witty: "Clever and lighthearted while still staying helpful and brief.",
};

export function normalizePagePath(rawPath) {
  if (!rawPath || typeof rawPath !== "string") {
    return "";
  }
  const trimmed = rawPath.trim();
  if (!trimmed) {
    return "";
  }
  const lower = trimmed.toLowerCase();
  if (lower.startsWith("javascript:") || lower.startsWith("data:") || lower.startsWith("vbscript:")) {
    return "";
  }

  let candidate = trimmed;
  if (lower.startsWith("http://") || lower.startsWith("https://")) {
    try {
      const parsed = new URL(trimmed);
      candidate = `${parsed.pathname}${parsed.search}${parsed.hash}`;
    } catch {
      return "";
    }
  }

  if (!candidate.startsWith("/")) {
    candidate = `/${candidate}`;
  }
  return candidate;
}

export function normalizeAudioMimeType(rawMime) {
  if (!rawMime || typeof rawMime !== "string") {
    return "audio/webm";
  }
  const base = rawMime.split(";")[0].trim().toLowerCase();
  return ALLOWED_AUDIO_MIMES.has(base) ? base : "audio/webm";
}

export function classifyGeminiError(error) {
  const status = error?.status || error?.code || error?.cause?.status;
  const msg = String(error?.message || error || "");
  const upper = msg.toUpperCase();

  if (
    status === 429 ||
    upper.includes("RESOURCE_EXHAUSTED") ||
    upper.includes("QUOTA") ||
    upper.includes("RATE LIMIT")
  ) {
    return {
      geminiStatus: "quota_exceeded",
      httpStatus: 429,
      message: "Gemini API quota exceeded. Please check your API key billing/limits.",
    };
  }

  if (
    status === 401 ||
    status === 403 ||
    upper.includes("API_KEY_INVALID") ||
    upper.includes("API KEY NOT VALID") ||
    upper.includes("PERMISSION_DENIED") ||
    upper.includes("UNAUTHORIZED")
  ) {
    return {
      geminiStatus: "inactive",
      httpStatus: 400,
      message: "Invalid or unauthorized Gemini API key.",
    };
  }

  return {
    geminiStatus: null,
    httpStatus: 502,
    message: msg || "Failed to reach Gemini API.",
  };
}

export async function verifyGeminiApiKey(apiKey) {
  const trimmed = typeof apiKey === "string" ? apiKey.trim() : "";
  if (!trimmed) {
    return {
      valid: false,
      geminiStatus: "inactive",
      message: "Gemini API key is required.",
    };
  }

  try {
    const ai = new GoogleGenAI({ apiKey: trimmed });
    await ai.interactions.create(
      {
        model: VERIFY_MODEL,
        input: "Reply with OK.",
        store: false,
      },
      { timeout: 15000, maxRetries: 1 }
    );
    return { valid: true, geminiStatus: "active" };
  } catch (error) {
    const classified = classifyGeminiError(error);
    return {
      valid: false,
      geminiStatus: classified.geminiStatus || "inactive",
      message: classified.message,
    };
  }
}

function buildSystemInstruction(assistantConfig, currentPath) {
  const {
    assistantName = "Ronin",
    businessName = "this website",
    businessType = "online service",
    businessDescription = "",
    tone = "Professional",
    enableNavigation = true,
    pages = [],
  } = assistantConfig;

  const toneNote = TONE_GUIDANCE[tone] || TONE_GUIDANCE.Professional;
  const navEnabled = Boolean(enableNavigation) && Array.isArray(pages) && pages.length > 0;

  const pageLines = navEnabled
    ? pages
        .map((p) => {
          const keywords = Array.isArray(p.keywords) && p.keywords.length > 0
            ? ` (keywords: ${p.keywords.join(", ")})`
            : "";
          return `- "${p.name}": ${p.path}${keywords}`;
        })
        .join("\n")
    : "Navigation is disabled or no pages are configured.";

  return [
    `You are ${assistantName}, the AI voice assistant for ${businessName} (${businessType}).`,
    businessDescription ? `Business context:\n${businessDescription}` : "",
    `Tone: ${tone} — ${toneNote}`,
    currentPath ? `Visitor's current page path: ${currentPath}` : "",
    `Configured website pages:\n${pageLines}`,
    "Guidelines:",
    "1. Keep replies concise, natural, and voice-friendly (1-3 short sentences, plain text without markdown bullets or asterisks).",
    "2. Only answer based on the business context and general helpfulness; never invent private policies or fake prices not provided.",
    navEnabled
      ? '3. If the visitor asks to go to, open, show, or navigate to one of the configured pages, set action to "navigate" and targetPath/targetPageName to the exact matching page from the list above. Otherwise set action to "none", targetPath to "", and targetPageName to "".'
      : '3. Always set action to "none", targetPath to "", and targetPageName to "".',
    "4. If audio is provided, transcribe what the visitor said accurately in the transcript field; otherwise set transcript to empty string.",
  ]
    .filter(Boolean)
    .join("\n\n");
}

function parseStructuredOutput(rawText) {
  if (!rawText || typeof rawText !== "string") {
    return {
      transcript: "",
      reply: "I didn't catch that. Could you please rephrase?",
      action: "none",
      targetPath: "",
      targetPageName: "",
    };
  }

  try {
    const parsed = JSON.parse(rawText);
    return {
      transcript: typeof parsed.transcript === "string" ? parsed.transcript.trim() : "",
      reply:
        typeof parsed.reply === "string" && parsed.reply.trim()
          ? parsed.reply.trim()
          : "How can I help you today?",
      action: parsed.action === "navigate" ? "navigate" : "none",
      targetPath: typeof parsed.targetPath === "string" ? parsed.targetPath.trim() : "",
      targetPageName:
        typeof parsed.targetPageName === "string" ? parsed.targetPageName.trim() : "",
    };
  } catch {
    return {
      transcript: "",
      reply: rawText.trim(),
      action: "none",
      targetPath: "",
      targetPageName: "",
    };
  }
}

export async function generateAssistantResponse({
  apiKey,
  assistantConfig,
  message = "",
  audioBase64 = "",
  mimeType = "",
  currentPath = "/",
  previousInteractionId = "",
}) {
  const ai = new GoogleGenAI({ apiKey });
  const systemInstruction = buildSystemInstruction(assistantConfig, currentPath);

  const responseFormat = {
    type: "text",
    mime_type: "application/json",
    schema: {
      type: "object",
      properties: {
        transcript: { type: "string" },
        reply: { type: "string" },
        action: { type: "string", enum: ["none", "navigate"] },
        targetPath: { type: "string" },
        targetPageName: { type: "string" },
      },
      required: ["transcript", "reply", "action", "targetPath", "targetPageName"],
    },
  };

  const inputPayload = audioBase64
    ? [
        {
          type: "audio",
          data: audioBase64,
          mime_type: normalizeAudioMimeType(mimeType),
        },
        {
          type: "text",
          text: "Transcribe the visitor's spoken message into transcript and reply helpfully.",
        },
      ]
    : message;

  const requestOptions = { timeout: 22000, maxRetries: 1 };

  const callModel = async (modelName, useThinkingConfig, prevId) => {
    const payload = {
      model: modelName,
      system_instruction: systemInstruction,
      input: inputPayload,
      response_format: responseFormat,
      ...(prevId ? { previous_interaction_id: prevId } : {}),
      ...(useThinkingConfig ? { generation_config: { thinking_level: "low" } } : {}),
    };
    return ai.interactions.create(payload, requestOptions);
  };

  let interaction;
  try {
    interaction = await callModel(CHAT_MODEL, true, previousInteractionId);
  } catch (error) {
    const errMsg = String(error?.message || "").toLowerCase();
    const classified = classifyGeminiError(error);
    if (classified.geminiStatus) {
      throw error;
    }

    if (previousInteractionId && (errMsg.includes("interaction") || error?.status === 404 || error?.status === 400)) {
      try {
        interaction = await callModel(CHAT_MODEL, true, "");
      } catch {
        interaction = await callModel(FALLBACK_CHAT_MODEL, false, "");
      }
    } else {
      interaction = await callModel(FALLBACK_CHAT_MODEL, false, "");
    }
  }

  const parsed = parseStructuredOutput(interaction.output_text);

  // Enforce strict navigation whitelist against configured pages
  let action = "none";
  let targetPath = "";
  let targetPageName = "";

  if (
    assistantConfig.enableNavigation &&
    parsed.action === "navigate" &&
    Array.isArray(assistantConfig.pages)
  ) {
    const normalizedTarget = normalizePagePath(parsed.targetPath);
    const matched = assistantConfig.pages.find(
      (page) => normalizePagePath(page.path) === normalizedTarget
    );
    if (matched) {
      action = "navigate";
      targetPath = normalizePagePath(matched.path);
      targetPageName = matched.name || parsed.targetPageName || targetPath;
    }
  }

  return {
    transcript: parsed.transcript,
    reply: parsed.reply,
    action,
    targetPath,
    targetPageName,
    interactionId: interaction.id || "",
  };
}
