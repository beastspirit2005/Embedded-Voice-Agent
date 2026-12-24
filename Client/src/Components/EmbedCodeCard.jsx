import { useState } from "react";
import {
  HiOutlineArrowTopRightOnSquare,
  HiOutlineCheck,
  HiOutlineClipboardDocument,
  HiOutlineCodeBracket,
} from "react-icons/hi2";
import { getPublicServerOrigin } from "../utils/config";

function EmbedCodeCard({ user }) {
  const [copied, setCopied] = useState(false);

  const serverOrigin = getPublicServerOrigin();
  const scriptTag = `<script src="${serverOrigin}/widget.js" data-id="${user?._id}"></script>`;
  const demoUrl = `/demo.html?id=${encodeURIComponent(user?._id || "")}`;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(scriptTag);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Fallback ignored if clipboard blocked
    }
  };

  return (
    <div className="rounded-3xl border border-black/5 bg-white shadow-sm p-6 space-y-4">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <div className="w-10 h-10 rounded-2xl bg-purple-100 text-purple-600 flex items-center justify-center text-xl">
            <HiOutlineCodeBracket />
          </div>
          <div>
            <h3 className="font-bold text-[#081028]">One-Line Website Embed</h3>
            <p className="text-xs text-[#64748b]">
              Paste before &lt;/body&gt; on any HTML, React, or Next.js website.
            </p>
          </div>
        </div>
      </div>

      <div className="relative rounded-2xl bg-[#081028] text-emerald-300 p-4 font-mono text-xs overflow-x-auto">
        <code>{scriptTag}</code>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={handleCopy}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-purple-500 to-emerald-500 text-white text-sm font-semibold shadow-sm hover:opacity-95 cursor-pointer"
        >
          {copied ? <HiOutlineCheck /> : <HiOutlineClipboardDocument />}
          <span>{copied ? "Copied Script Tag" : "Copy Embed Code"}</span>
        </button>

        <a
          href={demoUrl}
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-sm font-semibold text-[#081028] transition"
        >
          <span>Launch Demo Website</span>
          <HiOutlineArrowTopRightOnSquare />
        </a>
      </div>
    </div>
  );
}

export default EmbedCodeCard;
