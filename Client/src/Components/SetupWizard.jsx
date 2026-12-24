import { useState } from "react";
import axios from "axios";
import { HiOutlineKey, HiOutlineSparkles } from "react-icons/hi2";
import { ServerUrl } from "../utils/config";
import {
  BUSINESS_TYPES,
  STARTER_PAGES,
  THEMES,
  TONES,
} from "../utils/assistantConstants";
import PageListEditor from "./PageListEditor";

const STEPS = [
  "Identity & Business",
  "Voice, Tone & Theme",
  "Smart Navigation",
  "Gemini API Key",
];

function SetupWizard({ user, setUser }) {
  const [step, setStep] = useState(0);
  const [assistantName, setAssistantName] = useState(user?.assistantName || "Ronin");
  const [businessName, setBusinessName] = useState(user?.businessName || "");
  const [businessType, setBusinessType] = useState(user?.businessType || BUSINESS_TYPES[0]);
  const [businessDescription, setBusinessDescription] = useState(
    user?.businessDescription || ""
  );
  const [tone, setTone] = useState(user?.tone || "Professional");
  const [theme, setTheme] = useState(user?.theme || "light");
  const [enableVoice, setEnableVoice] = useState(user?.enableVoice ?? true);
  const [enableNavigation, setEnableNavigation] = useState(
    user?.enableNavigation ?? true
  );
  const [pages, setPages] = useState(
    user?.pages?.length ? user.pages : STARTER_PAGES
  );
  const [geminiApiKey, setGeminiApiKey] = useState("");
  const [showKey, setShowKey] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  const handleNext = () => {
    setErrorMsg("");
    if (step === 0 && (!assistantName.trim() || !businessName.trim())) {
      setErrorMsg("Please enter both an Assistant Name and Business Name.");
      return;
    }
    setStep((s) => Math.min(s + 1, STEPS.length - 1));
  };

  const handleFinish = async (e) => {
    e.preventDefault();
    setErrorMsg("");

    if (!geminiApiKey.trim() && !user?.hasGeminiKey) {
      setErrorMsg("Please enter your Gemini API key to activate your assistant.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await axios.put(
        `${ServerUrl}/api/user/assistant`,
        {
          assistantName,
          businessName,
          businessType,
          businessDescription,
          tone,
          theme,
          enableVoice,
          enableNavigation,
          pages,
          geminiApiKey: geminiApiKey.trim() || undefined,
        },
        { withCredentials: true }
      );
      setUser(res.data.user);
    } catch (error) {
      setErrorMsg(
        error?.response?.data?.message || "Failed to save assistant setup."
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto px-4 py-10">
      <div className="rounded-[32px] border border-black/5 bg-white shadow-[0_20px_80px_rgba(0,0,0,0.06)] p-6 sm:p-10">
        <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-purple-100 text-purple-700 text-xs font-semibold">
          <HiOutlineSparkles />
          Quick Setup ({step + 1} / {STEPS.length})
        </div>

        <h1 className="mt-4 text-3xl font-extrabold text-[#081028]">
          {STEPS[step]}
        </h1>
        <p className="mt-1 text-sm text-[#64748b]">
          Configure your embeddable AI voice assistant in under a minute.
        </p>

        {/* Progress Bar */}
        <div className="mt-6 grid grid-cols-4 gap-2">
          {STEPS.map((label, idx) => (
            <div key={label} className="space-y-1.5">
              <div
                className={`h-2 rounded-full transition ${
                  idx <= step
                    ? "bg-gradient-to-r from-purple-500 to-emerald-500"
                    : "bg-slate-200"
                }`}
              />
              <span className="hidden sm:block text-[11px] font-medium text-[#64748b] truncate">
                {label}
              </span>
            </div>
          ))}
        </div>

        <form onSubmit={handleFinish} className="mt-8 space-y-6">
          {step === 0 && (
            <div className="space-y-4">
              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-semibold text-[#081028] mb-1.5">
                    Assistant Name *
                  </label>
                  <input
                    type="text"
                    value={assistantName}
                    onChange={(e) => setAssistantName(e.target.value)}
                    placeholder="Ronin"
                    className="w-full h-11 px-4 rounded-xl border border-slate-200 focus:outline-none focus:border-purple-500"
                  />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-[#081028] mb-1.5">
                    Business / Website Name *
                  </label>
                  <input
                    type="text"
                    value={businessName}
                    onChange={(e) => setBusinessName(e.target.value)}
                    placeholder="Acme Studio"
                    className="w-full h-11 px-4 rounded-xl border border-slate-200 focus:outline-none focus:border-purple-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-semibold text-[#081028] mb-1.5">
                  Business Type
                </label>
                <select
                  value={businessType}
                  onChange={(e) => setBusinessType(e.target.value)}
                  className="w-full h-11 px-4 rounded-xl border border-slate-200 bg-white focus:outline-none focus:border-purple-500"
                >
                  {BUSINESS_TYPES.map((type) => (
                    <option key={type} value={type}>
                      {type}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-semibold text-[#081028] mb-1.5">
                  Business Description &amp; Knowledge Base
                </label>
                <textarea
                  rows={4}
                  value={businessDescription}
                  onChange={(e) => setBusinessDescription(e.target.value)}
                  placeholder="Describe your products, pricing tiers, support hours, and key FAQs so the voice assistant answers visitors accurately..."
                  className="w-full p-4 rounded-2xl border border-slate-200 focus:outline-none focus:border-purple-500 text-sm"
                />
              </div>
            </div>
          )}

          {step === 1 && (
            <div className="space-y-6">
              <div>
                <label className="block text-sm font-semibold text-[#081028] mb-2">
                  Conversation Tone
                </label>
                <div className="grid sm:grid-cols-2 gap-3">
                  {TONES.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setTone(item.id)}
                      className={`p-4 rounded-2xl border text-left transition cursor-pointer ${
                        tone === item.id
                          ? "border-purple-500 bg-purple-50/70"
                          : "border-slate-200 hover:bg-slate-50"
                      }`}
                    >
                      <div className="font-semibold text-[#081028]">{item.label}</div>
                      <div className="text-xs text-[#64748b] mt-0.5">{item.desc}</div>
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-sm font-semibold text-[#081028] mb-2">
                  Widget Theme
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  {THEMES.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setTheme(item.id)}
                      className={`p-3.5 rounded-2xl border text-left transition cursor-pointer ${
                        theme === item.id
                          ? "ring-2 ring-purple-500 border-purple-500"
                          : "border-slate-200"
                      }`}
                    >
                      <div
                        className={`h-8 rounded-lg border mb-2.5 flex items-center px-2 text-xs font-bold ${item.swatch}`}
                      >
                        Aa
                      </div>
                      <div className="text-sm font-semibold text-[#081028]">
                        {item.label}
                      </div>
                      <div className="text-[11px] text-[#64748b]">{item.desc}</div>
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex items-center justify-between p-4 rounded-2xl border border-slate-200 bg-[#f8fafc]">
                <div>
                  <h4 className="font-semibold text-[#081028]">
                    Enable Browser Voice (Speech-to-Text &amp; TTS)
                  </h4>
                  <p className="text-xs text-[#64748b]">
                    Visitors can speak into their mic and hear responses read aloud.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setEnableVoice(!enableVoice)}
                  className={`relative w-12 h-7 rounded-full transition cursor-pointer ${
                    enableVoice ? "bg-emerald-500" : "bg-slate-300"
                  }`}
                >
                  <span
                    className={`absolute top-1 left-1 w-5 h-5 rounded-full bg-white transition-transform ${
                      enableVoice ? "translate-x-5" : "translate-x-0"
                    }`}
                  />
                </button>
              </div>
            </div>
          )}

          {step === 2 && (
            <PageListEditor
              enableNavigation={enableNavigation}
              setEnableNavigation={setEnableNavigation}
              pages={pages}
              setPages={setPages}
            />
          )}

          {step === 3 && (
            <div className="space-y-4">
              <div className="p-4 rounded-2xl bg-purple-50 border border-purple-200 text-sm text-purple-900">
                <div className="font-semibold flex items-center gap-2">
                  <HiOutlineKey className="text-lg" />
                  Bring Your Own Gemini API Key
                </div>
                <p className="mt-1 text-xs text-purple-800 leading-5">
                  Your key is encrypted on the server and never exposed to visitors in the embed script. You can create a key in{" "}
                  <a
                    href="https://aistudio.google.com/apikey"
                    target="_blank"
                    rel="noreferrer"
                    className="underline font-semibold"
                  >
                    Google AI Studio
                  </a>
                  .
                </p>
              </div>

              <div>
                <label className="block text-sm font-semibold text-[#081028] mb-1.5">
                  Gemini API Key *
                </label>
                <div className="flex gap-2">
                  <input
                    type={showKey ? "text" : "password"}
                    value={geminiApiKey}
                    onChange={(e) => setGeminiApiKey(e.target.value)}
                    placeholder="AIzaSy..."
                    className="flex-1 h-11 px-4 rounded-xl border border-slate-200 font-mono text-sm focus:outline-none focus:border-purple-500"
                  />
                  <button
                    type="button"
                    onClick={() => setShowKey(!showKey)}
                    className="px-4 h-11 rounded-xl border border-slate-200 text-sm font-medium text-[#475569] hover:bg-slate-50 cursor-pointer"
                  >
                    {showKey ? "Hide" : "Show"}
                  </button>
                </div>
              </div>
            </div>
          )}

          {errorMsg && (
            <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-sm text-red-700">
              {errorMsg}
            </div>
          )}

          <div className="flex items-center justify-between pt-4 border-t border-slate-100">
            <button
              type="button"
              disabled={step === 0 || submitting}
              onClick={() => {
                setErrorMsg("");
                setStep((s) => Math.max(0, s - 1));
              }}
              className="px-5 h-11 rounded-xl border border-slate-200 text-sm font-semibold text-[#475569] hover:bg-slate-50 disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
            >
              Back
            </button>

            {step < STEPS.length - 1 ? (
              <button
                type="button"
                onClick={handleNext}
                className="px-6 h-11 rounded-xl bg-gradient-to-r from-purple-500 to-emerald-500 text-white text-sm font-semibold shadow-md hover:opacity-95 cursor-pointer"
              >
                Continue
              </button>
            ) : (
              <button
                type="submit"
                disabled={submitting}
                className="px-6 h-11 rounded-xl bg-gradient-to-r from-purple-500 to-emerald-500 text-white text-sm font-semibold shadow-md hover:opacity-95 disabled:opacity-60 cursor-pointer"
              >
                {submitting ? "Verifying & Saving..." : "Verify Key & Launch Dashboard"}
              </button>
            )}
          </div>
        </form>
      </div>
    </div>
  );
}

export default SetupWizard;
