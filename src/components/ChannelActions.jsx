import { useEffect, useRef, useState } from "react";
import { formatCopyChannelResult } from "../lib/formatCopyChannelResult.js";

export default function ChannelActions({
  channel,
  analysis,
  options,
}) {
  const [copyStatus, setCopyStatus] = useState("");
  const resetTimer = useRef(null);

  useEffect(
    () => () => {
      clearTimeout(resetTimer.current);
    },
    [],
  );

  async function copyResult() {
    clearTimeout(resetTimer.current);
    try {
      await navigator.clipboard.writeText(
        formatCopyChannelResult(channel, analysis, options),
      );
      setCopyStatus("Tersalin ✓");
    } catch {
      setCopyStatus("Gagal menyalin. Coba izinkan akses clipboard.");
    }

    resetTimer.current = setTimeout(() => setCopyStatus(""), 2000);
  }

  return (
    <section aria-label="Aksi hasil channel">
      <button
        type="button"
        onClick={copyResult}
        className="min-h-11 w-full rounded-lg border border-ol-border bg-ol-surface px-4 py-2 text-sm font-semibold text-ol-text transition-colors hover:bg-ol-surface-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ol-pink sm:w-auto"
      >
        Copy Hasil
      </button>
      <p
        role="status"
        aria-live="polite"
        className="mt-1 min-h-5 text-sm text-ol-muted"
      >
        {copyStatus}
      </p>
    </section>
  );
}
