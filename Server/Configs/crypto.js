import crypto from "node:crypto";

const PREFIX = "enc:v1:";

function getCipherKey() {
  const rawSecret =
    process.env.ENCRYPTION_KEY ||
    process.env.JWT_SECRET ||
    "ronin-local-dev-fallback-key";

  if (/^[0-9a-fA-F]{64}$/.test(rawSecret.trim())) {
    return Buffer.from(rawSecret.trim(), "hex");
  }
  return crypto.createHash("sha256").update(rawSecret).digest();
}

export function encryptSecret(plainText) {
  if (!plainText || typeof plainText !== "string") {
    return "";
  }
  const trimmed = plainText.trim();
  if (!trimmed) {
    return "";
  }
  if (trimmed.startsWith(PREFIX)) {
    return trimmed;
  }

  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv("aes-256-gcm", getCipherKey(), iv);
  const encrypted = Buffer.concat([
    cipher.update(trimmed, "utf8"),
    cipher.final(),
  ]);
  const tag = cipher.getAuthTag();

  return `${PREFIX}${iv.toString("hex")}:${tag.toString("hex")}:${encrypted.toString("hex")}`;
}

export function decryptSecret(storedValue) {
  if (!storedValue || typeof storedValue !== "string") {
    return "";
  }
  if (!storedValue.startsWith(PREFIX)) {
    return storedValue;
  }

  const body = storedValue.slice(PREFIX.length);
  const [ivHex, tagHex, dataHex] = body.split(":");
  if (!ivHex || !tagHex || !dataHex) {
    return "";
  }

  try {
    const decipher = crypto.createDecipheriv(
      "aes-256-gcm",
      getCipherKey(),
      Buffer.from(ivHex, "hex")
    );
    decipher.setAuthTag(Buffer.from(tagHex, "hex"));
    const decrypted = Buffer.concat([
      decipher.update(Buffer.from(dataHex, "hex")),
      decipher.final(),
    ]);
    return decrypted.toString("utf8");
  } catch {
    return "";
  }
}

export function maskApiKey(rawOrEncrypted) {
  const plain = decryptSecret(rawOrEncrypted);
  if (!plain) {
    return "";
  }
  if (plain.length <= 8) {
    return "••••••••";
  }
  return `${plain.slice(0, 4)}...${plain.slice(-4)}`;
}

export function sanitizeUser(userDoc) {
  if (!userDoc) {
    return null;
  }
  const obj =
    typeof userDoc.toObject === "function" ? userDoc.toObject() : { ...userDoc };
  const rawKey = decryptSecret(obj.geminiApiKey);
  delete obj.geminiApiKey;
  delete obj.__v;

  return {
    ...obj,
    hasGeminiKey: Boolean(rawKey),
    geminiKeyMasked: rawKey ? maskApiKey(rawKey) : "",
  };
}
