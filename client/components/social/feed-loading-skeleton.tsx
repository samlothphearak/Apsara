function SkeletonBlock({ className }: { className: string }) {
  return (
    <div
      aria-hidden="true"
      className={`animate-pulse rounded-lg bg-white/[0.08] ${className}`}
    />
  );
}

export function FeedLoadingSkeleton({
  showComposer = true,
}: {
  showComposer?: boolean;
}) {
  return (
    <div aria-hidden="true" className="space-y-4 sm:space-y-5">
      {showComposer && (
        <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-4 sm:p-5">
          <div className="flex items-center gap-3">
            <SkeletonBlock className="h-10 w-10 shrink-0 rounded-full" />
            <SkeletonBlock className="h-10 flex-1 rounded-full" />
          </div>
          <div className="mt-4 flex gap-3 border-t border-white/[0.06] pt-4">
            <SkeletonBlock className="h-8 flex-1" />
            <SkeletonBlock className="h-8 flex-1" />
          </div>
        </div>
      )}

      {[0, 1].map((item) => (
        <article
          key={item}
          className="rounded-2xl border border-white/10 bg-white/[0.03] p-4 sm:p-5"
        >
          <div className="flex items-center gap-3">
            <SkeletonBlock className="h-10 w-10 shrink-0 rounded-full" />
            <div className="flex-1 space-y-2">
              <SkeletonBlock className="h-3 w-32" />
              <SkeletonBlock className="h-3 w-24" />
            </div>
          </div>
          <div className="mt-5 space-y-2.5">
            <SkeletonBlock className="h-3 w-full" />
            <SkeletonBlock className="h-3 w-5/6" />
            <SkeletonBlock className="h-3 w-2/3" />
          </div>
          <div className="mt-5 flex gap-6 border-t border-white/[0.06] pt-4">
            <SkeletonBlock className="h-4 w-16" />
            <SkeletonBlock className="h-4 w-20" />
          </div>
        </article>
      ))}
    </div>
  );
}
