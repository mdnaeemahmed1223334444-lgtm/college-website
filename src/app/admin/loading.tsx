export default function AdminPortalLoading() {
  return (
    <div
      className="space-y-5 sm:space-y-6 w-full max-w-7xl mx-auto"
      aria-busy="true"
      aria-label="Loading admin module"
    >
      {/* Hero banner skeleton */}
      <div className="rounded-3xl border border-slate-200/80 bg-white p-5 sm:p-6 shadow-2xs space-y-3">
        <div className="sp-shimmer h-3.5 w-36 rounded-full" />
        <div className="sp-shimmer h-7 w-72 max-w-full rounded-xl" />
        <div className="flex flex-wrap gap-2 pt-1">
          <div className="sp-shimmer h-9 w-28 rounded-xl" />
          <div className="sp-shimmer h-9 w-32 rounded-xl" />
          <div className="sp-shimmer h-9 w-28 rounded-xl" />
        </div>
      </div>

      {/* 4 KPI cards skeleton */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        {[0, 1, 2, 3].map((i) => (
          <div
            key={i}
            className="rounded-2xl border border-slate-200/80 bg-white p-4 sm:p-5 space-y-3 shadow-2xs"
          >
            <div className="flex items-center justify-between">
              <div className="sp-shimmer h-3 w-20 rounded-full" />
              <div className="sp-shimmer h-8 w-8 rounded-xl" />
            </div>
            <div className="sp-shimmer h-8 w-24 rounded-lg" />
            <div className="sp-shimmer h-3 w-32 rounded-full" />
          </div>
        ))}
      </div>

      {/* 2-Column content skeleton */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {[0, 1].map((i) => (
          <div
            key={i}
            className="rounded-2xl border border-slate-200/80 bg-white p-5 space-y-3 shadow-2xs"
          >
            <div className="sp-shimmer h-4 w-44 rounded-md" />
            <div className="sp-shimmer h-20 w-full rounded-xl" />
            <div className="sp-shimmer h-20 w-full rounded-xl" />
          </div>
        ))}
      </div>
    </div>
  );
}
