import { parseLinks } from "../lib/parseLinks.js";

const PLACEHOLDERS = {
  long: "https://www.youtube.com/watch?v=dQw4w9WgXcQ\nhttps://youtu.be/M7lc1UVf-VE",
  shorts:
    "https://www.youtube.com/shorts/dQw4w9WgXcQ\nhttps://www.youtube.com/shorts/M7lc1UVf-VE",
};

export default function LinkInput({
  tab,
  rawText,
  onRawTextChange,
  onAnalyze,
  isLoading = false,
  statusMessage = "",
  textareaRef,
}) {
  const { valid } = parseLinks(rawText);
  const isEmpty = rawText.trim().length === 0;
  const labelId = `${tab}-input-label`;
  const countId = `${tab}-link-count`;

  return (
    <div>
      <label id={labelId} htmlFor={`${tab}-links`} className="sr-only">
        Daftar link video YouTube
      </label>
      <textarea
        id={`${tab}-links`}
        ref={textareaRef}
        aria-labelledby={labelId}
        aria-describedby={countId}
        rows={8}
        value={rawText}
        onChange={(event) => onRawTextChange(event.target.value)}
        placeholder={PLACEHOLDERS[tab]}
        className="max-h-72 min-h-48 w-full resize-y rounded-lg border border-ol-border bg-ol-surface-2 p-4 text-sm leading-6 text-ol-text placeholder:text-ol-muted/70 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ol-pink"
      />
      <p id={countId} aria-live="polite" className="mt-2 text-sm text-ol-muted">
        {valid.length} link terdeteksi
      </p>
      {isEmpty && (
        <p className="mt-3 text-sm text-ol-muted">
          Tip: paste video dari channel yang sama supaya hasilnya lebih akurat.
        </p>
      )}
      <button
        type="button"
        disabled={isEmpty || isLoading}
        onClick={() => onAnalyze(tab)}
        title={isEmpty ? "Tempel link dulu" : undefined}
        className="mt-5 flex min-h-12 w-full items-center justify-center gap-2 rounded-lg bg-ol-red-btn px-4 py-3 font-bold text-white transition-colors hover:bg-red-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ol-pink disabled:cursor-not-allowed disabled:bg-ol-surface-2 disabled:text-ol-muted"
      >
        {isLoading ? (
          <>
            <span
              aria-hidden="true"
              className="size-4 animate-spin rounded-full border-2 border-white/40 border-t-white motion-reduce:animate-none"
            />
            Lagi narik data dari YouTube...
          </>
        ) : (
          "CEK VIRAL 🔥"
        )}
      </button>
      <p
        role="status"
        aria-live="polite"
        className="mt-3 text-sm text-ol-muted"
      >
        {statusMessage}
      </p>
    </div>
  );
}
