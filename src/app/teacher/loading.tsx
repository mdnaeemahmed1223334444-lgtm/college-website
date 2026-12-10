export default function TeacherPortalLoading() {
  return (
    <div className="space-y-5 w-full max-w-6xl mx-auto" aria-busy="true" aria-label="Loading teacher portal">
      <div className="rounded-3xl border border-emerald-200/60 bg-white p-6 space-y-3 shadow-2xs">
        <div className="sp-shimmer h-3.5 w-32 rounded-full" />
        <div className="sp-shimmer h-7 w-64 max-w-full rounded-xl" />
        <div className="flex gap-2 pt-1">
          <div className="sp-shimmer h-9 w-32 rounded-xl" />
          <div className="sp-shimmer h-9 w-28 rounded-xl" />
        </div>
      </div>
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="rounded-2xl border border-slate-200/80 bg-white p-5 space-y-3">
            <div className="sp-shimmer h-3 w-20 rounded-full" />
            <div className="sp-shimmer h-8 w-20 rounded-lg" />
          </div>
        ))}
      </div>
    </div>
  );
}
