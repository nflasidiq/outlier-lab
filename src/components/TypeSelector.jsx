const TYPES = [
  { key: "long", label: "Video Panjang" },
  { key: "shorts", label: "Shorts" },
];

export default function TypeSelector({ value, onChange, disabled = false }) {
  return (
    <div role="group" aria-label="Jenis video" className="space-y-2">
      <p className="text-sm font-medium text-ol-text">Jenis video</p>
      <div className="grid grid-cols-2 gap-2">
        {TYPES.map((type) => (
          <button
            key={type.key}
            type="button"
            aria-pressed={value === type.key}
            disabled={disabled}
            onClick={() => onChange(type.key)}
            className={`min-h-10 rounded-lg border px-3 py-2 text-sm font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ol-pink disabled:opacity-50 ${
              value === type.key
                ? "border-ol-pink bg-ol-pink/15 text-ol-pink"
                : "border-ol-border bg-ol-surface-2 text-ol-muted hover:text-ol-text"
            }`}
          >
            {type.label}
          </button>
        ))}
      </div>
    </div>
  );
}
