const WINDOWS = [
  { key: "all", label: "Semua" },
  { key: "12m", label: "12 bulan" },
  { key: "6m", label: "6 bulan" },
  { key: "90d", label: "90 hari" },
];

export default function WindowSelector({ value, onChange, disabled = false }) {
  return (
    <div role="group" aria-label="Rentang waktu" className="space-y-2">
      <p className="text-sm font-medium text-ol-text">Rentang waktu</p>
      <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap">
        {WINDOWS.map((window) => (
          <button
            key={window.key}
            type="button"
            aria-pressed={value === window.key}
            disabled={disabled}
            onClick={() => onChange(window.key)}
            className={`min-h-10 rounded-lg border px-3 py-2 text-sm font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ol-pink disabled:opacity-50 ${
              value === window.key
                ? "border-ol-pink bg-ol-pink/15 text-ol-pink"
                : "border-ol-border bg-ol-surface-2 text-ol-muted hover:text-ol-text"
            }`}
          >
            {window.label}
          </button>
        ))}
      </div>
    </div>
  );
}
