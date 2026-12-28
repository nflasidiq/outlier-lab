import { CHANNEL_VIDEO_LIMITS } from "../config/rules.js";

const NUMBER_FORMATTER = new Intl.NumberFormat("id-ID");

function estimateQuota(limit, videoCount) {
  const requestedVideos = Number.isFinite(videoCount)
    ? Math.min(limit, Math.max(0, videoCount))
    : limit;
  return 1 + 2 * Math.ceil(requestedVideos / 50);
}

export default function ChannelInput({
  input,
  limit,
  channel,
  isBusy,
  onInputChange,
  onLimitChange,
  onAnalyze,
}) {
  const quota = estimateQuota(limit, channel?.videoCount);

  function submit(event) {
    event.preventDefault();
    onAnalyze();
  }

  return (
    <form onSubmit={submit} className="space-y-4">
      <div>
        <label
          htmlFor="channel-input"
          className="block text-sm font-medium text-ol-text"
        >
          Link channel atau @handle
        </label>
        <input
          id="channel-input"
          type="text"
          value={input}
          onChange={(event) => onInputChange(event.target.value)}
          placeholder="https://youtube.com/@channel atau @channel"
          autoComplete="url"
          disabled={isBusy}
          className="mt-2 min-h-11 w-full rounded-lg border border-ol-border bg-ol-surface-2 px-3 py-2 text-sm text-ol-text placeholder:text-ol-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ol-pink disabled:opacity-60"
        />
      </div>

      <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-end">
        <div>
          <label
            htmlFor="channel-limit"
            className="block text-sm font-medium text-ol-text"
          >
            Jumlah video terbaru
          </label>
          <select
            id="channel-limit"
            value={limit}
            onChange={(event) => onLimitChange(Number(event.target.value))}
            disabled={isBusy}
            className="mt-2 min-h-11 w-full rounded-lg border border-ol-border bg-ol-surface-2 px-3 py-2 text-sm text-ol-text focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ol-pink disabled:opacity-60"
          >
            {CHANNEL_VIDEO_LIMITS.map((option) => (
              <option key={option} value={option}>
                {NUMBER_FORMATTER.format(option)} video
              </option>
            ))}
          </select>
        </div>
        <button
          type="submit"
          disabled={isBusy || input.trim() === ""}
          className="min-h-11 rounded-lg bg-ol-red-btn px-5 py-2 text-sm font-bold text-white transition-colors hover:brightness-110 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ol-pink disabled:cursor-not-allowed disabled:opacity-50"
        >
          {isBusy ? (
            <span className="inline-flex items-center gap-2">
              <span
                aria-hidden="true"
                className="motion-safe:animate-spin"
              >
                ◌
              </span>
              MENGAMBIL DATA...
            </span>
          ) : (
            "ANALISIS CHANNEL"
          )}
        </button>
      </div>

      <p className="text-xs text-ol-muted">
        Perkiraan kuota: sampai {NUMBER_FORMATTER.format(quota)} unit.
        Perkiraan, penggunaan aktual bisa lebih rendah.
      </p>
    </form>
  );
}
