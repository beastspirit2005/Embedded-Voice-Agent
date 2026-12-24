import { HiOutlineArrowRightOnRectangle } from "react-icons/hi2";
import axios from "axios";
import { useNavigate } from "react-router-dom";
import logo from "../assets/logo.png";
import { ServerUrl } from "../utils/config";

function Navbar({ user, setUser }) {
  const navigate = useNavigate();

  const handleLogout = async () => {
    try {
      await axios.get(`${ServerUrl}/api/auth/logout`, { withCredentials: true });
    } catch {
      // Clear local session regardless
    } finally {
      setUser(null);
      navigate("/login", { replace: true });
    }
  };

  const statusBadge =
    !user?.hasGeminiKey
      ? { label: "Key Missing", cls: "bg-amber-50 text-amber-700 border-amber-200" }
      : user?.geminiStatus === "quota_exceeded"
        ? { label: "Gemini Quota Exceeded", cls: "bg-amber-50 text-amber-700 border-amber-200" }
        : user?.geminiStatus === "inactive"
          ? { label: "Invalid Key", cls: "bg-red-50 text-red-700 border-red-200" }
          : { label: "Gemini Active", cls: "bg-emerald-50 text-emerald-700 border-emerald-200" };

  return (
    <header className="sticky top-0 z-30 border-b border-black/5 bg-white/85 backdrop-blur-md">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-gradient-to-r from-purple-500 to-emerald-500 p-2 flex items-center justify-center shadow-sm">
            <img src={logo} alt="Ronin" className="w-full h-full object-contain" />
          </div>
          <div>
            <div className="font-extrabold text-lg text-[#081028] leading-tight">
              Ronin
            </div>
            <div className="text-xs text-[#64748b]">AI Voice Assistant Studio</div>
          </div>
        </div>

        <div className="flex items-center gap-3 flex-wrap justify-end">
          <span
            className={`hidden sm:inline-flex items-center px-3 py-1 rounded-full border text-xs font-semibold ${statusBadge.cls}`}
          >
            {statusBadge.label}
          </span>

          <span className="inline-flex items-center px-3 py-1 rounded-full bg-purple-50 border border-purple-200 text-purple-700 text-xs font-semibold">
            {user?.plan === "pro" ? "Pro (Demo)" : "Free"} • {user?.totalMessages || 0}/
            {user?.requestLimit || 200}
          </span>

          <div className="hidden md:flex flex-col items-end text-right">
            <span className="text-sm font-semibold text-[#081028] leading-tight">
              {user?.name}
            </span>
            <span className="text-xs text-[#64748b]">{user?.email}</span>
          </div>

          <button
            type="button"
            onClick={handleLogout}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-sm font-medium text-[#081028] transition cursor-pointer"
          >
            <HiOutlineArrowRightOnRectangle className="text-base" />
            <span>Logout</span>
          </button>
        </div>
      </div>
    </header>
  );
}

export default Navbar;
