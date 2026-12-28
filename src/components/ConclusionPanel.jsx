import RedoCandidates from "./RedoCandidates.jsx";

const NUMBER_FORMATTER = new Intl.NumberFormat("id-ID");

function formatNumber(value) {
  return value === null || value === undefined
    ? "-"
    : NUMBER_FORMATTER.format(value);
}

function formatPercent(value) {
  return value === null || value === undefined ? "-" : `${value.toFixed(1)}%`;
}

function videoUrl(video) {
  return (
    video.url ??
    `https://www.youtube.com/watch?v=${encodeURIComponent(video.id)}`
  );
}

function SmallSample({ count }) {
  return count < 3 ? (
    <span className="rounded-full border border-ol-yellow/40 bg-ol-yellow/10 px-2 py-1 text-xs font-semibold text-ol-yellow">
      Sampel kecil (n={count})
    </span>
  ) : null;
}

export default function ConclusionPanel({ analysis, groupKey }) {
  const { stats, patterns, outliers, topShare, candidates, trend, notices } =
    analysis;
  const groupLabel = groupKey === "long" ? "Video Panjang" : "Shorts";

  return (
    <section
      aria-labelledby="channel-conclusion-title"
      className="space-y-4 rounded-xl border border-ol-pink/40 bg-ol-pink/5 p-4 sm:p-5"
    >
      <div className="flex flex-wrap items-center gap-3">
        <h2
          id="channel-conclusion-title"
          className="text-lg font-bold text-ol-text"
        >
          Kesimpulan — {groupLabel}
        </h2>
        <SmallSample count={stats.count} />
      </div>

      <section aria-labelledby="channel-summary-title" className="space-y-3">
        <div>
          <h3 id="channel-summary-title" className="font-semibold text-ol-text">
            Ringkasan
          </h3>
          <p className="mt-1 text-xs text-ol-muted">
            Sampel perhitungan: n={stats.count}; {stats.totalCount} video
            ditampilkan, {stats.runningCount} masih berjalan.
          </p>
        </div>
        <div className="grid grid-cols-2 gap-2 lg:grid-cols-4">
          <article className="rounded-lg border border-ol-border bg-ol-surface p-3">
            <h4 className="text-xs font-semibold text-ol-muted">Jumlah</h4>
            <p className="mt-1 text-lg font-bold tabular-nums text-ol-text">
              {stats.count} <span className="text-xs font-normal">video</span>
            </p>
            <p className="text-xs text-ol-muted">sampel n={stats.count}</p>
          </article>
          <article className="rounded-lg border border-ol-border bg-ol-surface p-3">
            <h4 className="text-xs font-semibold text-ol-muted">
              Median views
            </h4>
            <p className="mt-1 text-lg font-bold tabular-nums text-ol-text">
              {formatNumber(stats.median)}
            </p>
            <p className="text-xs text-ol-muted">sampel n={stats.count}</p>
          </article>
          <article className="rounded-lg border border-ol-border bg-ol-surface p-3">
            <h4 className="text-xs font-semibold text-ol-muted">
              Rata-rata views
            </h4>
            <p className="mt-1 text-lg font-bold tabular-nums text-ol-text">
              {formatNumber(stats.average)}
            </p>
            <p className="text-xs text-ol-muted">sampel n={stats.count}</p>
          </article>
          <article className="rounded-lg border border-ol-border bg-ol-surface p-3">
            <h4 className="text-xs font-semibold text-ol-muted">
              Porsi views 10% teratas
            </h4>
            <p className="mt-1 text-lg font-bold tabular-nums text-ol-text">
              {formatPercent(topShare === null ? null : topShare * 100)}
            </p>
            <p className="text-xs text-ol-muted">sampel n={stats.count}</p>
          </article>
        </div>
      </section>

      <section aria-labelledby="channel-patterns-title" className="space-y-2">
        <h3 id="channel-patterns-title" className="font-semibold text-ol-text">
          Pola terbaik{" "}
          <span className="text-xs text-ol-muted">
            (sampel n={stats.count})
          </span>
        </h3>
        {patterns.length > 0 ? (
          <ol className="space-y-2">
            {patterns.map((item) => (
              <li
                key={item.pattern}
                className="flex flex-wrap items-center gap-2 rounded-lg border border-ol-border bg-ol-surface p-3 text-sm"
              >
                <span className="font-bold text-ol-text">{item.pattern}</span>
                <span className="text-ol-muted">
                  {item.count} video · median skor{" "}
                  {item.medianScore === null
                    ? "-"
                    : `${item.medianScore.toFixed(2)}x`}{" "}
                  · viral {formatPercent(item.viralPercent)}
                </span>
                {item.sampleSmall && (
                  <span className="rounded-full border border-ol-yellow/40 bg-ol-yellow/10 px-2 py-1 text-xs font-semibold text-ol-yellow">
                    Sampel kecil (n={item.count})
                  </span>
                )}
                {item.action && (
                  <span className="font-semibold text-ol-yellow">
                    Saran: {item.action}
                  </span>
                )}
              </li>
            ))}
          </ol>
        ) : (
          <p className="text-sm text-ol-muted">
            Belum ada video yang cukup umur untuk menilai pola.
          </p>
        )}
      </section>

      <section aria-labelledby="channel-outliers-title" className="space-y-2">
        <h3 id="channel-outliers-title" className="font-semibold text-ol-text">
          Video outlier{" "}
          <span className="text-xs text-ol-muted">
            (skor ≥ 3; maksimal 5; sampel n={stats.count})
          </span>
        </h3>
        {outliers.length > 0 ? (
          <ol className="list-inside list-decimal space-y-2">
            {outliers.map((video) => (
              <li key={video.id} className="text-sm">
                <a
                  href={videoUrl(video)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-medium text-ol-text underline underline-offset-2 hover:text-ol-pink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ol-pink"
                >
                  {video.title}
                </a>
                <span className="ml-2 text-ol-muted">
                  {formatNumber(video.views)} views · skor{" "}
                  {video.score.toFixed(1)}x
                </span>
              </li>
            ))}
          </ol>
        ) : (
          <p className="text-sm text-ol-muted">
            Belum ada outlier pada kelompok dan rentang ini.
          </p>
        )}
      </section>

      <section aria-labelledby="channel-candidates-title" className="space-y-2">
        <h3
          id="channel-candidates-title"
          className="font-semibold text-ol-text"
        >
          Kandidat dibuat ulang{" "}
          <span className="text-xs text-ol-muted">
            (sampel n={stats.count})
          </span>
        </h3>
        <RedoCandidates candidates={candidates} />
      </section>

      <section aria-labelledby="channel-trend-title" className="space-y-1">
        <h3 id="channel-trend-title" className="font-semibold text-ol-text">
          Tren 90 hari
        </h3>
        {trend.status === "available" ? (
          <p className="text-sm text-ol-muted">
            Median views: {formatNumber(trend.recentMedian)} (90 hari terakhir,
            n={trend.recentCount}) dibanding{" "}
            {formatNumber(trend.previousMedian)} (90 hari sebelumnya, n=
            {trend.previousCount});{" "}
            {trend.changePercent >= 0 ? "naik" : "turun"}{" "}
            {formatPercent(Math.abs(trend.changePercent))}.
          </p>
        ) : (
          <p className="text-sm text-ol-muted">
            Data belum cukup (90 hari terakhir n={trend.recentCount}; 90 hari
            sebelumnya n={trend.previousCount}).
          </p>
        )}
      </section>

      {notices.length > 0 && (
        <ul aria-label="Catatan kesimpulan" className="space-y-1">
          {notices.map((notice, index) => (
            <li key={`${notice}-${index}`} className="text-sm text-ol-muted">
              <span aria-hidden="true">ℹ </span>
              {notice}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
