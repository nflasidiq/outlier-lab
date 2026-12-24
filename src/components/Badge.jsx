const BADGES = {
  VIRAL: {
    icon: "🔥",
    label: "VIRAL",
    className: "border-ol-pink bg-ol-pink/15 text-ol-pink",
  },
  LUMAYAN: {
    icon: "✨",
    label: "LUMAYAN",
    className: "border-ol-yellow bg-ol-yellow/15 text-ol-yellow",
  },
  NORMAL: {
    icon: "⚪",
    label: "NORMAL",
    className: "border-[#3f3f3f] bg-[#2a2a2a] text-[#c8c8c8]",
  },
  DI_BAWAH_NORMAL: {
    icon: "📉",
    label: "DI BAWAH",
    className: "border-[#2a2a2a] bg-[#1a1a1a] text-[#a0a0a0]",
  },
  TIDAK_BISA_DIHITUNG: {
    icon: "➖",
    label: "TIDAK BISA DIHITUNG",
    className: "border-[#2a2a2a] bg-[#1a1a1a] text-[#a0a0a0]",
  },
};

export default function Badge({ label }) {
  const badge = BADGES[label] ?? BADGES.TIDAK_BISA_DIHITUNG;

  return (
    <span
      className={`inline-flex items-center gap-1 whitespace-nowrap rounded-full border px-2.5 py-1 text-xs font-semibold ${badge.className}`}
    >
      <span aria-hidden="true">{badge.icon}</span>
      {badge.label}
    </span>
  );
}
