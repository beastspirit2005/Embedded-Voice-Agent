import User from "../Models/user.model.js";
import { decryptSecret, encryptSecret, sanitizeUser } from "../Configs/crypto.js";
import {
  classifyGeminiError,
  generateAssistantResponse,
  normalizePagePath,
  verifyGeminiApiKey,
} from "../Configs/gemini.js";

const VALID_TONES = new Set(["Professional", "Casual", "Friendly", "Witty"]);
const VALID_THEMES = new Set(["light", "dark", "glass", "neon"]);

function sanitizePages(rawPages) {
  if (!Array.isArray(rawPages)) {
    return [];
  }
  const cleaned = [];
  const seenPaths = new Set();

  for (const item of rawPages.slice(0, 25)) {
    const name = typeof item?.name === "string" ? item.name.trim().slice(0, 60) : "";
    const path = normalizePagePath(item?.path);
    if (!name || !path || seenPaths.has(path)) {
      continue;
    }
    seenPaths.add(path);

    const keywords = Array.isArray(item?.keywords)
      ? item.keywords
          .map((k) => (typeof k === "string" ? k.trim().slice(0, 40) : ""))
          .filter(Boolean)
          .slice(0, 15)
      : typeof item?.keywords === "string"
        ? item.keywords
            .split(",")
            .map((k) => k.trim().slice(0, 40))
            .filter(Boolean)
            .slice(0, 15)
        : [];

    cleaned.push({ name, path, keywords });
  }

  return cleaned;
}

export const getCurrentUser = async (req, res) => {
  try {
    const user = await User.findById(req.userId);
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }
    return res.status(200).json({ message: "User found", user: sanitizeUser(user) });
  } catch (error) {
    return res.status(500).json({ message: `getCurrentUser error: ${error.message}` });
  }
};

export const updateAssistant = async (req, res) => {
  try {
    const user = await User.findById(req.userId);
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    const {
      assistantName,
      businessName,
      businessType,
      businessDescription,
      tone,
      theme,
      enableVoice,
      enableNavigation,
      pages,
      geminiApiKey,
    } = req.body;

    const trimmedAssistant =
      typeof assistantName === "string" ? assistantName.trim().slice(0, 60) : user.assistantName;
    const trimmedBusiness =
      typeof businessName === "string" ? businessName.trim().slice(0, 100) : user.businessName;

    if (!trimmedAssistant || !trimmedBusiness) {
      return res
        .status(400)
        .json({ message: "Assistant name and Business name are required." });
    }

    if (typeof geminiApiKey === "string" && geminiApiKey.trim()) {
      const check = await verifyGeminiApiKey(geminiApiKey);
      if (!check.valid) {
        return res
          .status(check.geminiStatus === "quota_exceeded" ? 429 : 400)
          .json({ message: check.message, geminiStatus: check.geminiStatus });
      }
      user.geminiApiKey = encryptSecret(geminiApiKey);
      user.geminiStatus = "active";
    } else if (!decryptSecret(user.geminiApiKey)) {
      return res
        .status(400)
        .json({ message: "A valid Gemini API key is required to complete setup." });
    }

    user.assistantName = trimmedAssistant;
    user.businessName = trimmedBusiness;
    if (typeof businessType === "string") {
      user.businessType = businessType.trim().slice(0, 60);
    }
    if (typeof businessDescription === "string") {
      user.businessDescription = businessDescription.trim().slice(0, 2000);
    }
    if (VALID_TONES.has(tone)) {
      user.tone = tone;
    }
    if (VALID_THEMES.has(theme)) {
      user.theme = theme;
    }
    if (typeof enableVoice === "boolean") {
      user.enableVoice = enableVoice;
    }
    if (typeof enableNavigation === "boolean") {
      user.enableNavigation = enableNavigation;
    }
    if (pages !== undefined) {
      user.pages = sanitizePages(pages);
    }

    user.isSetupComplete = true;
    await user.save();

    return res.status(200).json({
      message: "Assistant configuration saved",
      user: sanitizeUser(user),
    });
  } catch (error) {
    return res.status(500).json({ message: `updateAssistant error: ${error.message}` });
  }
};

export const updateGeminiKey = async (req, res) => {
  try {
    const user = await User.findById(req.userId);
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    const { geminiApiKey } = req.body;
    if (!geminiApiKey || typeof geminiApiKey !== "string" || !geminiApiKey.trim()) {
      return res.status(400).json({ message: "Gemini API key is required." });
    }

    const check = await verifyGeminiApiKey(geminiApiKey);
    if (!check.valid) {
      return res
        .status(check.geminiStatus === "quota_exceeded" ? 429 : 400)
        .json({ message: check.message, geminiStatus: check.geminiStatus });
    }

    user.geminiApiKey = encryptSecret(geminiApiKey);
    user.geminiStatus = "active";
    await user.save();

    return res.status(200).json({
      message: "Gemini API key verified and updated",
      user: sanitizeUser(user),
    });
  } catch (error) {
    return res.status(500).json({ message: `updateGeminiKey error: ${error.message}` });
  }
};

export const togglePlan = async (req, res) => {
  try {
    const user = await User.findById(req.userId);
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    const targetPlan = req.body?.plan === "pro" ? "pro" : "free";
    user.plan = targetPlan;
    if (targetPlan === "pro") {
      user.requestLimit = 10000;
      user.proExpiresAt = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);
    } else {
      user.requestLimit = 200;
      user.proExpiresAt = null;
    }

    await user.save();
    return res.status(200).json({
      message: `Switched to ${targetPlan.toUpperCase()} plan (Demo)`,
      user: sanitizeUser(user),
    });
  } catch (error) {
    return res.status(500).json({ message: `togglePlan error: ${error.message}` });
  }
};

export const testChat = async (req, res) => {
  try {
    const user = await User.findById(req.userId);
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    const message = typeof req.body?.message === "string" ? req.body.message.trim() : "";
    const audioBase64 =
      typeof req.body?.audioBase64 === "string" ? req.body.audioBase64.trim() : "";
    const mimeType = typeof req.body?.mimeType === "string" ? req.body.mimeType : "";

    if (!audioBase64 && (!message || message.length > 1000)) {
      return res.status(400).json({ message: "Message must be between 1 and 1000 characters." });
    }
    if (audioBase64 && audioBase64.length > 3_500_000) {
      return res.status(400).json({ message: "Audio recording is too large. Please keep it brief." });
    }

    const apiKey = decryptSecret(user.geminiApiKey);
    if (!apiKey) {
      return res.status(400).json({ message: "Please configure your Gemini API key first." });
    }

    if (user.plan === "free" && user.totalMessages >= user.requestLimit) {
      return res.status(429).json({
        message: "Free plan response limit (200) reached. Switch to Pro (Demo) to continue.",
        limitReached: true,
      });
    }

    try {
      const result = await generateAssistantResponse({
        apiKey,
        assistantConfig: user,
        message,
        audioBase64,
        mimeType,
        currentPath: typeof req.body?.currentPath === "string" ? req.body.currentPath : "/",
        previousInteractionId:
          typeof req.body?.previousInteractionId === "string" ? req.body.previousInteractionId : "",
      });

      const updated = await User.findByIdAndUpdate(
        user._id,
        { $inc: { totalMessages: 1 }, $set: { geminiStatus: "active" } },
        { new: true }
      );

      return res.status(200).json({
        ...result,
        user: sanitizeUser(updated),
      });
    } catch (aiError) {
      console.error("[Ronin testChat Gemini error]", aiError?.status || aiError?.code, aiError?.message);
      const classified = classifyGeminiError(aiError);
      if (classified.geminiStatus) {
        user.geminiStatus = classified.geminiStatus;
        await user.save();
      }
      return res.status(classified.httpStatus).json({
        message: classified.message,
        geminiStatus: user.geminiStatus,
        user: sanitizeUser(user),
      });
    }
  } catch (error) {
    return res.status(500).json({ message: `testChat error: ${error.message}` });
  }
};
