import { HiOutlinePlus, HiOutlineTrash } from "react-icons/hi2";
import { STARTER_PAGES } from "../utils/assistantConstants";

function PageListEditor({
  enableNavigation,
  setEnableNavigation,
  pages,
  setPages,
}) {
  const addBlankPage = () => {
    setPages((prev) => [...prev, { name: "", path: "/", keywords: "" }]);
  };

  const addStarterPage = (starter) => {
    setPages((prev) => {
      if (prev.some((p) => p.path === starter.path)) {
        return prev;
      }
      return [...prev, { ...starter }];
    });
  };

  const updatePage = (index, field, value) => {
    setPages((prev) =>
      prev.map((page, idx) => (idx === index ? { ...page, [field]: value } : page))
    );
  };

  const removePage = (index) => {
    setPages((prev) => prev.filter((_, idx) => idx !== index));
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-4 p-4 rounded-2xl border border-slate-200 bg-[#f8fafc]">
        <div>
          <h4 className="font-semibold text-[#081028]">Smart Voice Navigation</h4>
          <p className="text-xs text-[#64748b] mt-0.5">
            Allow visitors to say things like &ldquo;Take me to pricing&rdquo; to navigate routes.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setEnableNavigation(!enableNavigation)}
          className={`relative w-12 h-7 rounded-full transition cursor-pointer ${
            enableNavigation ? "bg-emerald-500" : "bg-slate-300"
          }`}
          aria-label="Toggle smart navigation"
        >
          <span
            className={`absolute top-1 left-1 w-5 h-5 rounded-full bg-white transition-transform ${
              enableNavigation ? "translate-x-5" : "translate-x-0"
            }`}
          />
        </button>
      </div>

      {enableNavigation && (
        <>
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-medium text-[#64748b]">Quick add:</span>
            {STARTER_PAGES.map((starter) => (
              <button
                key={starter.path}
                type="button"
                onClick={() => addStarterPage(starter)}
                className="px-2.5 py-1 rounded-lg text-xs font-medium bg-purple-50 text-purple-700 border border-purple-200 hover:bg-purple-100 transition cursor-pointer"
              >
                + {starter.name} ({starter.path})
              </button>
            ))}
          </div>

          <div className="space-y-3">
            {pages.length === 0 && (
              <p className="text-sm text-[#64748b] italic">
                No pages configured yet. Add routes below or click a quick-add chip.
              </p>
            )}
            {pages.map((page, index) => (
              <div
                key={index}
                className="grid sm:grid-cols-12 gap-2.5 items-center p-3 rounded-2xl border border-slate-200 bg-white"
              >
                <input
                  type="text"
                  value={page.name || ""}
                  onChange={(e) => updatePage(index, "name", e.target.value)}
                  placeholder="Page Name (e.g. Pricing)"
                  className="sm:col-span-3 h-10 px-3 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-purple-500"
                />
                <input
                  type="text"
                  value={page.path || ""}
                  onChange={(e) => updatePage(index, "path", e.target.value)}
                  placeholder="/pricing"
                  className="sm:col-span-3 h-10 px-3 rounded-xl border border-slate-200 text-sm font-mono focus:outline-none focus:border-purple-500"
                />
                <input
                  type="text"
                  value={
                    Array.isArray(page.keywords)
                      ? page.keywords.join(", ")
                      : page.keywords || ""
                  }
                  onChange={(e) => updatePage(index, "keywords", e.target.value)}
                  placeholder="Keywords: plans, cost, billing"
                  className="sm:col-span-5 h-10 px-3 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-purple-500"
                />
                <button
                  type="button"
                  onClick={() => removePage(index)}
                  className="sm:col-span-1 h-10 flex items-center justify-center rounded-xl text-slate-400 hover:text-red-600 hover:bg-red-50 transition cursor-pointer"
                  title="Remove page"
                >
                  <HiOutlineTrash />
                </button>
              </div>
            ))}
          </div>

          <button
            type="button"
            onClick={addBlankPage}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-dashed border-purple-300 text-purple-700 hover:bg-purple-50 text-sm font-medium transition cursor-pointer"
          >
            <HiOutlinePlus />
            <span>Add Custom Route</span>
          </button>
        </>
      )}
    </div>
  );
}

export default PageListEditor;
