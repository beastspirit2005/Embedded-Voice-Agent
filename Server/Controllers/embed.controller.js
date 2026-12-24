import mongoose from "mongoose";
import User from "../Models/user.model.js";
import { decryptSecret } from "../Configs/crypto.js";
import { classifyGeminiError, generateAssistantResponse } from "../Configs/gemini.js";

export const getEmbedConfig = async (req, res) => {
  try {
    const { assistantId } = req.params;
    if (!mongoose.Types.ObjectId.isValid(assistantId)) {
      return res.status(404).json({ message: "Assistant not found" });
    }

    const user = await User.findById(assistantId).lean();
    if (!user) {
      return res.status(404).json({ message: "Assistant not found" });
    }

    const hasKey = Boolean(decryptSecret(user.geminiApiKey));
    const limitReached = user.plan === "free" && user.totalMessages >= user.requestLimit;

    return res.status(200).json({
      assistantId: user._id,
      assistantName: user.assistantName,
      businessName: user.businessName,
      tone: user.tone,
      theme: user.theme,
      enableVoice: user.enableVoice,
      enableNavigation: user.enableNavigation,
      pages: (user.pages || []).map((p) => ({ name: p.name, path: p.path })),
      isReady: Boolean(user.isSetupComplete && hasKey && user.geminiStatus === "active"),
      limitReached,
      status: user.geminiStatus,
    });
  } catch (error) {
    return res.status(500).json({ message: `getEmbedConfig error: ${error.message}` });
  }
};

export const embedChat = async (req, res) => {
  try {
    const { assistantId } = req.params;
    if (!mongoose.Types.ObjectId.isValid(assistantId)) {
      return res.status(404).json({ message: "Assistant not found" });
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

    const user = await User.findById(assistantId);
    if (!user || !user.isSetupComplete) {
      return res.status(404).json({ message: "Assistant is not configured yet." });
    }

    const apiKey = decryptSecret(user.geminiApiKey);
    if (!apiKey) {
      return res.status(503).json({ message: "Assistant Gemini API key is missing." });
    }

    if (user.plan === "free" && user.totalMessages >= user.requestLimit) {
      return res.status(429).json({
        message: "This assistant has reached its free plan response limit.",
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

      await User.findByIdAndUpdate(user._id, {
        $inc: { totalMessages: 1 },
        $set: { geminiStatus: "active" },
      });

      return res.status(200).json(result);
    } catch (aiError) {
      console.error("[Ronin embedChat Gemini error]", aiError?.status || aiError?.code, aiError?.message);
      const classified = classifyGeminiError(aiError);
      if (classified.geminiStatus) {
        user.geminiStatus = classified.geminiStatus;
        await user.save();
      }
      return res.status(classified.httpStatus).json({
        message: classified.message,
      });
    }
  } catch (error) {
    return res.status(500).json({ message: `embedChat error: ${error.message}` });
  }
};
