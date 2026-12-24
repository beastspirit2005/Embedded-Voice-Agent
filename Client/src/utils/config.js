export const ServerUrl = (import.meta.env.VITE_SERVER_URL || "").replace(/\/+$/, "");

export function getPublicServerOrigin() {
  if (ServerUrl) return ServerUrl;
  if (typeof window !== "undefined") return window.location.origin;
  return "";
}
