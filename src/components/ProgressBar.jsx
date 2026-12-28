const NUMBER_FORMATTER = new Intl.NumberFormat("id-ID");

export default function ProgressBar({
  status,
  progress,
  requestedLimit,
  onCancel,
}) {
  if (!["resolving", "loading"].includes(status)) {
    return null;
  }

  const hasTotal = progress.total > 0;
  const max = hasTotal ? progress.total : Math.max(requestedLimit, 1);
  const current = Math.min(progress.loaded, max);
  const percentage = Math.min((current / max) * 100, 100);
  const message =
    status === "resolving"
      ? "Mencari channel..."
      : hasTotal
        ? `Menarik video ${NUMBER_FORMATTER.format(progress.loaded)} dari sekitar ${NUMBER_FORMATTER.format(progress.total)}`
        : `Menarik video ${NUMBER_FORMATTER.format(progress.loaded)} · jumlah video total tidak tersedia`;

  return (
    <section
      aria-label="Progres pengambilan video"
      className="rounded-lg border border-ol-border bg-ol-surface-2 p-4"
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <p
          role="status"
          aria-live="polite"
          aria-atomic="true"
          className="text-sm font-medium text-ol-text"
        >
          {message}
        </p>
        <button
          type="button"
          onClick={onCancel}
          aria-label="Batalkan pengambilan video channel"
          className="min-h-11 rounded-lg border border-ol-border px-4 py-2 text-sm font-semibold text-ol-text hover:bg-ol-surface focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ol-pink"
        >
          Batal
        </button>
      </div>
      <div
        role="progressbar"
        aria-label="Video berhasil dimuat"
        aria-valuemin={0}
        aria-valuemax={max}
        aria-valuenow={current}
        aria-valuetext={message}
        className="mt-3 h-2 overflow-hidden rounded-full bg-ol-bg"
      >
        <div
          className="h-full rounded-full bg-ol-pink transition-[width] motion-reduce:transition-none"
          style={{ width: `${percentage}%` }}
        />
      </div>
    </section>
  );
}
