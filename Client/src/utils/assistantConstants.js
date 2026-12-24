export const TONES = [
  { id: "Professional", label: "Professional", desc: "Clear, polite, and business-ready" },
  { id: "Casual", label: "Casual", desc: "Relaxed and conversational" },
  { id: "Friendly", label: "Friendly", desc: "Warm and approachable" },
  { id: "Witty", label: "Witty", desc: "Clever and lighthearted" },
];

export const THEMES = [
  {
    id: "light",
    label: "Light",
    desc: "Clean white card",
    swatch: "bg-white border-slate-200 text-slate-900",
  },
  {
    id: "dark",
    label: "Dark",
    desc: "Sleek slate mode",
    swatch: "bg-slate-900 border-slate-700 text-white",
  },
  {
    id: "glass",
    label: "Glass",
    desc: "Frosted translucent",
    swatch: "bg-white/70 backdrop-blur border-purple-200 text-slate-900",
  },
  {
    id: "neon",
    label: "Neon",
    desc: "Cyber emerald glow",
    swatch: "bg-zinc-950 border-emerald-500 text-emerald-300",
  },
];

export const BUSINESS_TYPES = [
  "SaaS / Software",
  "E-Commerce",
  "Agency / Services",
  "Portfolio",
  "Healthcare",
  "Education",
  "Other",
];

export const STARTER_PAGES = [
  { name: "Home", path: "/", keywords: ["home", "main", "start", "landing"] },
  { name: "Features", path: "/features", keywords: ["features", "capabilities", "what you do"] },
  { name: "Pricing", path: "/pricing", keywords: ["pricing", "plans", "cost", "price"] },
  { name: "Contact", path: "/contact", keywords: ["contact", "support", "email", "help"] },
];
