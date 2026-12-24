const compactNumber = new Intl.NumberFormat("id-ID", {
  notation: "compact",
  maximumFractionDigits: 1,
});
const fullNumber = new Intl.NumberFormat("id-ID");

function NumberCard({ label, value, fullValue }) {
  return (
    <article
      className="min-w-0 rounded-xl border border-ol-border bg-ol-surface p-4"
      title={fullValue === undefined ? undefined : fullNumber.format(fullValue)}
    >
      <h3 className="text-xs font-semibold uppercase tracking-wide text-ol-muted">
        {label}
      </h3>
      <p className="mt-2 truncate text-2xl font-bold tabular-nums text-ol-text">
        {value}
      </p>
    </article>
  );
}

export default function SummaryCards({ stats }) {
  const top = stats.top;
  const topValue = top
    ? `${top.title} (${top.score === null ? "-" : `${top.score.toFixed(1)}x`})`
    : "-";

  return (
    <section aria-label="Ringkasan analisis">
      <h2 className="sr-only">Ringkasan</h2>
      <div className="grid grid-cols-2 gap-3">
        <NumberCard
          label="Median"
          value={
            stats.median === null ? "-" : compactNumber.format(stats.median)
          }
          fullValue={stats.median ?? undefined}
        />
        <NumberCard label="Video diperiksa" value={stats.count} />
        <NumberCard
          label="Rata-rata views"
          value={compactNumber.format(stats.average)}
          fullValue={stats.average}
        />
        <article className="min-w-0 rounded-xl border border-ol-border bg-ol-surface p-4">
          <h3 className="text-xs font-semibold uppercase tracking-wide text-ol-muted">
            Paling viral
          </h3>
          {top ? (
            <a
              href={top.url}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-2 block focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ol-pink"
              title={top.title}
            >
              <span className="line-clamp-2 text-sm font-semibold text-ol-text hover:underline">
                {top.title}
              </span>
              <span className="mt-1 block text-lg font-bold tabular-nums text-ol-pink">
                {top.score === null ? "-" : `${top.score.toFixed(1)}x`}
              </span>
            </a>
          ) : (
            <p className="mt-2 text-2xl font-bold text-ol-text">{topValue}</p>
          )}
        </article>
      </div>
    </section>
  );
}
