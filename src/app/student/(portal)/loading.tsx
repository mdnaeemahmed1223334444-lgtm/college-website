export default function StudentPortalLoading() {
  return (
    <div
      className="space-y-5 sm:space-y-6 w-full max-w-full"
      aria-busy="true"
      aria-label="Loading student portal section"
    >
      {/* Header skeleton */}
      <div className="flex items-center justify-between gap-4">
        <div className="space-y-2 w-56">
          <div className="sp-shimmer h-3 w-28 rounded-full" />
          <div className="sp-shimmer h-7 w-52 rounded-xl" />
        </div>
        <div className="hidden sm:flex gap-2">
          <div className="sp-shimmer h-9 w-28 rounded-xl" />
          <div className="sp-shimmer h-9 w-24 rounded-xl" />
        </div>
      </div>

      {/* Hero banner skeleton */}
      <div className="rounded-3xl border border-slate-200/80 bg-white p-5 sm:p-6 shadow-2xs">
        <div className="flex flex-col sm:flex-row sm:items-center gap-4">
          <div className="sp-shimmer h-16 w-16 sm:h-20 sm:w-20 rounded-2xl shrink-0" />
          <div className="space-y-2.5 flex-1">
            <div className="sp-shimmer h-5 w-48 max-w-full rounded-lg" />
            <div className="sp-shimmer h-3.5 w-32 rounded-md" />
            <div className="flex flex-wrap gap-2 pt-1">
              <div className="sp-shimmer h-6 w-24 rounded-full" />
              <div className="sp-shimmer h-6 w-20 rounded-full" />
              <div className="sp-shimmer h-6 w-20 rounded-full" />
            </div>
          </div>
        </div>
      </div>

      {/* 4 Stat cards skeleton */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {[0, 1, 2, 3].map((i) => (
          <div
            key={i}
            className="rounded-2xl border border-slate-200/80 bg-white p-4 space-y-3 shadow-2xs"
          >
            <div className="flex items-center justify-between">
              <div className="sp-shimmer h-3 w-16 rounded-full" />
              <div className="sp-shimmer h-6 w-6 rounded-lg" />
            </div>
            <div className="sp-shimmer h-7 w-20 rounded-lg" />
          </div>
        ))}
      </div>

      {/* Main section cards skeleton */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {[0, 1].map((i) => (
          <div
            key={i}
            className="rounded-2xl border border-slate-200/80 bg-white p-5 space-y-3 shadow-2xs"
          >
            <div className="sp-shimmer h-4 w-36 rounded-md" />
            <div className="sp-shimmer h-16 w-full rounded-xl" />
            <div className="sp-shimmer h-16 w-full rounded-xl" />
          </div>
        ))}
      </div>
    </div>
  );
}
