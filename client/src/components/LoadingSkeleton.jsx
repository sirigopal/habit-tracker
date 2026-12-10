export default function LoadingSkeleton({ cards = 4 }) {
  return (
    <div className="space-y-6 animate-pulse">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[1, 2, 3, 4].map((n) => (
          <div
            key={n}
            className="h-28 rounded-2xl border border-slate-200/70 bg-white p-5 dark:border-slate-800 dark:bg-slate-900"
          >
            <div className="h-3 w-24 rounded bg-slate-200 dark:bg-slate-800" />
            <div className="mt-4 h-7 w-16 rounded bg-slate-200 dark:bg-slate-800" />
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {Array.from({ length: cards }).map((_, idx) => (
          <div
            key={idx}
            className="h-36 rounded-2xl border border-slate-200/70 bg-white p-5 dark:border-slate-800 dark:bg-slate-900"
          >
            <div className="flex items-center gap-3">
              <div className="h-7 w-7 rounded-xl bg-slate-200 dark:bg-slate-800" />
              <div className="h-4 w-48 rounded bg-slate-200 dark:bg-slate-800" />
            </div>
            <div className="mt-4 h-3 w-64 rounded bg-slate-100 dark:bg-slate-800/70" />
            <div className="mt-6 h-5 w-full rounded bg-slate-100 dark:bg-slate-800/70" />
          </div>
        ))}
      </div>
    </div>
  );
}
