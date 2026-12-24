import { useEffect, useRef, useState } from "react";
import { formatCopyResult } from "../lib/formatCopyResult.js";

export default function ActionButtons({ tab, result, onCheckAgain, onReset }) {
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
      await navigator.clipboard.writeText(formatCopyResult(tab, result));
      setCopyStatus("Tersalin ✓");
    } catch {
      setCopyStatus("Gagal menyalin");
    }

    resetTimer.current = setTimeout(() => setCopyStatus(""), 2000);
  }

  return (
    <section aria-label="Aksi hasil analisis" className="space-y-2">
      <div className="grid gap-2 sm:grid-cols-3">
        <button
          type="button"
          onClick={copyResult}
          className="min-h-11 rounded-lg border border-ol-border bg-ol-surface px-4 py-2 text-sm font-semibold text-ol-text transition-colors hover:bg-ol-surface-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ol-pink sm:col-span-1"
        >
          Copy Hasil
        </button>
        <button
          type="button"
          onClick={onCheckAgain}
          className="min-h-11 rounded-lg border border-ol-border bg-ol-surface px-4 py-2 text-sm font-semibold text-ol-text transition-colors hover:bg-ol-surface-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ol-pink"
        >
          Cek Lagi
        </button>
        <button
          type="button"
          onClick={onReset}
          className="min-h-11 rounded-lg border border-ol-border bg-ol-surface px-4 py-2 text-sm font-semibold text-ol-muted transition-colors hover:bg-ol-surface-2 hover:text-ol-text focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ol-pink"
        >
          Hapus Semua
        </button>
      </div>
      <p
        role="status"
        aria-live="polite"
        className="min-h-5 text-sm text-ol-muted"
      >
        {copyStatus}
      </p>
    </section>
  );
}
