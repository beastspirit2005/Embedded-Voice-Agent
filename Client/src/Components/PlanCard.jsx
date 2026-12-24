import { useState } from "react";
import axios from "axios";
import { HiOutlineBolt, HiOutlineKey } from "react-icons/hi2";
import { ServerUrl } from "../utils/config";

function PlanCard({ user, setUser }) {
  const [newKey, setNewKey] = useState("");
  const [savingKey, setSavingKey] = useState(false);
  const [togglingPlan, setTogglingPlan] = useState(false);
  const [feedback, setFeedback] = useState({ type: "", text: "" });

  const used = user?.totalMessages || 0;
  const limit = user?.requestLimit || 200;
  const pct = Math.min(100, Math.round((used / limit) * 100));

  const handleUpdateKey = async (e) => {
    e.preventDefault();
    if (!newKey.trim()) return;

    setSavingKey(true);
    setFeedback({ type: "", text: "" });
    try {
      const res = await axios.put(
        `${ServerUrl}/api/user/gemini-key`,
        { geminiApiKey: newKey.trim() },
        { withCredentials: true }
      );
      setUser(res.data.user);
      setNewKey("");
      setFeedback({ type: "success", text: "Gemini API key verified and updated." });
    } catch (error) {
      setFeedback({
        type: "error",
        text: error?.response?.data?.message || "Failed to verify Gemini API key.",
      });
    } finally {
      setSavingKey(false);
    }
  };

  const handleTogglePlan = async () => {
    const nextPlan = user?.plan === "pro" ? "free" : "pro";
    setTogglingPlan(true);
    setFeedback({ type: "", text: "" });
    try {
      const res = await axios.put(
        `${ServerUrl}/api/user/plan`,
        { plan: nextPlan },
        { withCredentials: true }
      );
      setUser(res.data.user);
      setFeedback({ type: "success", text: res.data.message });
    } catch (error) {
      setFeedback({
        type: "error",
        text: error?.response?.data?.message || "Failed to switch plan.",
      });
    } finally {
      setTogglingPlan(false);
    }
  };

  return (
    <div className="rounded-3xl border border-black/5 bg-white shadow-sm p-6 space-y-5">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h3 className="font-bold text-[#081028] flex items-center gap-2">
            <HiOutlineBolt className="text-purple-500" />
            Usage &amp; Plan ({user?.plan === "pro" ? "Pro Demo" : "Free"})
          </h3>
          <p className="text-xs text-[#64748b] mt-0.5">
            {used} of {limit.toLocaleString()} AI responses used
          </p>
        </div>
        <button
          type="button"
          disabled={togglingPlan}
          onClick={handleTogglePlan}
          className="px-3.5 py-2 rounded-xl border border-purple-200 bg-purple-50 hover:bg-purple-100 text-purple-700 text-xs font-semibold transition cursor-pointer disabled:opacity-60"
        >
          {togglingPlan
            ? "Switching..."
            : user?.plan === "pro"
              ? "Revert to Free (Demo)"
              : "Switch to Pro (Demo)"}
        </button>
      </div>

      <div className="w-full h-2.5 rounded-full bg-slate-100 overflow-hidden">
        <div
          className="h-full rounded-full bg-gradient-to-r from-purple-500 to-emerald-500 transition-all"
          style={{ width: `${pct}%` }}
        />
      </div>

      <form onSubmit={handleUpdateKey} className="pt-2 border-t border-slate-100 space-y-2.5">
        <div className="flex items-center justify-between text-xs">
          <span className="font-semibold text-[#081028] flex items-center gap-1.5">
            <HiOutlineKey />
            BYOK Gemini Key
          </span>
          <span className="font-mono text-[#64748b]">
            {user?.hasGeminiKey ? `Saved: ${user.geminiKeyMasked}` : "Not configured"}
          </span>
        </div>

        <div className="flex gap-2">
          <input
            type="password"
            value={newKey}
            onChange={(e) => setNewKey(e.target.value)}
            placeholder="Paste new AIza... key to replace"
            className="flex-1 h-10 px-3.5 rounded-xl border border-slate-200 text-sm font-mono focus:outline-none focus:border-purple-500"
          />
          <button
            type="submit"
            disabled={savingKey || !newKey.trim()}
            className="px-4 h-10 rounded-xl bg-[#081028] text-white text-xs font-semibold hover:opacity-90 disabled:opacity-50 cursor-pointer"
          >
            {savingKey ? "Checking..." : "Update Key"}
          </button>
        </div>
      </form>

      {feedback.text && (
        <p
          className={`text-xs px-3 py-2 rounded-xl ${
            feedback.type === "error"
              ? "bg-red-50 text-red-700 border border-red-200"
              : "bg-emerald-50 text-emerald-700 border border-emerald-200"
          }`}
        >
          {feedback.text}
        </p>
      )}
    </div>
  );
}

export default PlanCard;
