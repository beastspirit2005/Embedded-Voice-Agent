import { useState } from "react";
import axios from "axios";
import { ServerUrl } from "../utils/config";
import {
  BUSINESS_TYPES,
  THEMES,
  TONES,
} from "../utils/assistantConstants";
import Navbar from "../Components/Navbar";
import SetupWizard from "../Components/SetupWizard";
import PageListEditor from "../Components/PageListEditor";
import AssistantPreview from "../Components/AssistantPreview";
import EmbedCodeCard from "../Components/EmbedCodeCard";
import PlanCard from "../Components/PlanCard";

function AssistantDashboard({ user, setUser }) {
  const [activeTab, setActiveTab] = useState("general");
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
  const [pages, setPages] = useState(user?.pages || []);
  const [saving, setSaving] = useState(false);
  const [saveFeedback, setSaveFeedback] = useState({ type: "", text: "" });

  const handleSaveConfig = async (e) => {
    e.preventDefault();
    setSaving(true);
    setSaveFeedback({ type: "", text: "" });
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
        },
        { withCredentials: true }
      );
      setUser(res.data.user);
      setSaveFeedback({ type: "success", text: "Changes saved and live on widget!" });
    } catch (error) {
      setSaveFeedback({
        type: "error",
        text: error?.response?.data?.message || "Failed to save configuration.",
      });
    } finally {
      setSaving(false);
    }
  };

  const draftConfig = {
    assistantName,
    businessName,
    tone,
    theme,
    enableVoice,
    enableNavigation,
    pages,
  };

  return (
    <main className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
      <div className="grid lg:grid-cols-12 gap-8 items-start">
        {/* Left Column: Configuration */}
        <div className="lg:col-span-7 space-y-6">
          <form
            onSubmit={handleSaveConfig}
            className="rounded-3xl border border-black/5 bg-white shadow-sm p-6 sm:p-8 space-y-6"
          >
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 pb-4">
              <div>
                <h2 className="text-2xl font-extrabold text-[#081028]">
                  Assistant Configuration
                </h2>
                <p className="text-xs text-[#64748b] mt-0.5">
                  Customize behavior, appearance, and voice-driven page routes.
                </p>
              </div>

              <div className="flex gap-1.5 bg-slate-100 p-1 rounded-xl">
                {[
                  { id: "general", label: "General" },
                  { id: "appearance", label: "Voice & Theme" },
                  { id: "navigation", label: "Navigation" },
                ].map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveTab(tab.id)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer ${
                      activeTab === tab.id
                        ? "bg-white text-[#081028] shadow-xs"
                        : "text-[#64748b] hover:text-[#081028]"
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            </div>

            {activeTab === "general" && (
              <div className="space-y-4">
                <div className="grid sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-semibold text-[#081028] mb-1.5">
                      Assistant Name
                    </label>
                    <input
                      type="text"
                      value={assistantName}
                      onChange={(e) => setAssistantName(e.target.value)}
                      className="w-full h-11 px-4 rounded-xl border border-slate-200 focus:outline-none focus:border-purple-500"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-semibold text-[#081028] mb-1.5">
                      Business Name
                    </label>
                    <input
                      type="text"
                      value={businessName}
                      onChange={(e) => setBusinessName(e.target.value)}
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
                    Business Context &amp; Knowledge Base
                  </label>
                  <textarea
                    rows={5}
                    value={businessDescription}
                    onChange={(e) => setBusinessDescription(e.target.value)}
                    className="w-full p-4 rounded-2xl border border-slate-200 text-sm focus:outline-none focus:border-purple-500"
                  />
                </div>
              </div>
            )}

            {activeTab === "appearance" && (
              <div className="space-y-6">
                <div>
                  <label className="block text-sm font-semibold text-[#081028] mb-2">
                    Tone
                  </label>
                  <div className="grid sm:grid-cols-2 gap-3">
                    {TONES.map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => setTone(item.id)}
                        className={`p-3.5 rounded-2xl border text-left transition cursor-pointer ${
                          tone === item.id
                            ? "border-purple-500 bg-purple-50/70"
                            : "border-slate-200 hover:bg-slate-50"
                        }`}
                      >
                        <div className="font-semibold text-sm text-[#081028]">
                          {item.label}
                        </div>
                        <div className="text-xs text-[#64748b]">{item.desc}</div>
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
                        className={`p-3 rounded-2xl border text-left transition cursor-pointer ${
                          theme === item.id
                            ? "ring-2 ring-purple-500 border-purple-500"
                            : "border-slate-200"
                        }`}
                      >
                        <div
                          className={`h-7 rounded-lg border mb-2 flex items-center px-2 text-xs font-bold ${item.swatch}`}
                        >
                          Aa
                        </div>
                        <div className="text-xs font-semibold text-[#081028]">
                          {item.label}
                        </div>
                      </button>
                    ))}
                  </div>
                </div>

                <div className="flex items-center justify-between p-4 rounded-2xl border border-slate-200 bg-[#f8fafc]">
                  <div>
                    <h4 className="font-semibold text-sm text-[#081028]">
                      Enable Voice Input &amp; Speech Playback
                    </h4>
                    <p className="text-xs text-[#64748b]">
                      Shows microphone button and reads AI answers aloud.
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

            {activeTab === "navigation" && (
              <PageListEditor
                enableNavigation={enableNavigation}
                setEnableNavigation={setEnableNavigation}
                pages={pages}
                setPages={setPages}
              />
            )}

            {saveFeedback.text && (
              <div
                className={`text-sm px-4 py-2.5 rounded-xl border ${
                  saveFeedback.type === "error"
                    ? "bg-red-50 border-red-200 text-red-700"
                    : "bg-emerald-50 border-emerald-200 text-emerald-700"
                }`}
              >
                {saveFeedback.text}
              </div>
            )}

            <div className="flex justify-end pt-2 border-t border-slate-100">
              <button
                type="submit"
                disabled={saving}
                className="px-6 h-11 rounded-xl bg-gradient-to-r from-purple-500 to-emerald-500 text-white text-sm font-semibold shadow-sm hover:opacity-95 disabled:opacity-60 cursor-pointer"
              >
                {saving ? "Saving..." : "Save Changes"}
              </button>
            </div>
          </form>

          <EmbedCodeCard user={user} />
          <PlanCard user={user} setUser={setUser} />
        </div>

        {/* Right Column: Live Voice Preview */}
        <div className="lg:col-span-5 lg:sticky lg:top-24 space-y-4">
          <div className="px-1">
            <h3 className="text-lg font-bold text-[#081028]">
              Interactive Voice Preview
            </h3>
            <p className="text-xs text-[#64748b]">
              Test your saved business knowledge, Web Speech mic, and Smart Navigation live.
            </p>
          </div>
          <AssistantPreview
            user={user}
            setUser={setUser}
            draftConfig={draftConfig}
          />
        </div>
      </div>
    </main>
  );
}

function Home({ user, setUser }) {
  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-50/70 via-white to-emerald-50/70">
      <Navbar user={user} setUser={setUser} />

      {!user?.isSetupComplete ? (
        <SetupWizard user={user} setUser={setUser} />
      ) : (
        <AssistantDashboard
          key={user?._id || "dashboard"}
          user={user}
          setUser={setUser}
        />
      )}
    </div>
  );
}

export default Home;
