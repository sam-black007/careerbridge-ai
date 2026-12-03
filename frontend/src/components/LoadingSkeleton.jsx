export default function LoadingSkeleton({
  variant = 'line',
  rows = 4,
  className = '',
}) {
  if (variant === 'page') {
    return (
      <div
        aria-busy="true"
        aria-label="Loading content"
        className={`space-y-6 ${className}`}
      >
        <div className="h-8 w-64 rounded-md bg-[#292938] motion-safe:animate-pulse" />
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <div
              key={i}
              className="h-24 rounded-lg border border-[#292938] bg-[#181821] p-5"
            >
              <div className="h-3 w-24 rounded-md bg-[#292938] motion-safe:animate-pulse" />
              <div className="mt-4 h-6 w-16 rounded-md bg-[#292938] motion-safe:animate-pulse" />
            </div>
          ))}
        </div>
        <div className="h-64 rounded-lg border border-[#292938] bg-[#181821] p-6">
          <div className="space-y-3">
            {Array.from({ length: 5 }).map((_, i) => (
              <div
                key={i}
                className="h-4 w-full rounded-md bg-[#292938] motion-safe:animate-pulse"
              />
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (variant === 'card') {
    return (
      <div
        aria-busy="true"
        aria-label="Loading content"
        className={`space-y-3 rounded-lg border border-[#292938] bg-[#181821] p-5 ${className}`}
      >
        <div className="h-4 w-1/3 rounded-md bg-[#292938] motion-safe:animate-pulse" />
        <div className="h-3 w-2/3 rounded-md bg-[#292938] motion-safe:animate-pulse" />
        <div className="h-3 w-1/2 rounded-md bg-[#292938] motion-safe:animate-pulse" />
      </div>
    );
  }

  if (variant === 'table') {
    return (
      <div
        aria-busy="true"
        aria-label="Loading content"
        className={`space-y-3 p-4 ${className}`}
      >
        {Array.from({ length: rows }).map((_, i) => (
          <div key={i} className="flex items-center gap-4">
            <div className="h-4 w-1/4 rounded-md bg-[#292938] motion-safe:animate-pulse" />
            <div className="h-4 w-1/4 rounded-md bg-[#292938] motion-safe:animate-pulse" />
            <div className="h-4 w-1/5 rounded-md bg-[#292938] motion-safe:animate-pulse" />
            <div className="h-4 w-1/6 rounded-md bg-[#292938] motion-safe:animate-pulse" />
          </div>
        ))}
      </div>
    );
  }

  return (
    <div
      aria-busy="true"
      aria-label="Loading content"
      className={`space-y-2 ${className}`}
    >
      {Array.from({ length: rows }).map((_, i) => (
        <div
          key={i}
          className="h-4 w-full rounded-md bg-[#292938] motion-safe:animate-pulse"
        />
      ))}
    </div>
  );
}
