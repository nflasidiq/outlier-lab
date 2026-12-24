export default function RecommendationCard({ recommendation }) {
  const isNone = recommendation.type === "NONE";
  const basedOnTitles = recommendation.basedOn
    .slice(0, 3)
    .map((title) => title.trim())
    .filter(Boolean);

  return (
    <section
      aria-labelledby="recommendation-title"
      className={`rounded-xl border-l-4 p-5 ${
        isNone
          ? "border-ol-border bg-ol-surface"
          : "border-ol-pink bg-ol-pink/10"
      }`}
    >
      <h2
        id="recommendation-title"
        className="text-xs font-bold uppercase tracking-wide text-ol-muted"
      >
        <span aria-hidden="true">{isNone ? "🔍" : "💡"} </span>
        Rekomendasi
      </h2>
      <p className="mt-3 text-base font-semibold leading-relaxed text-ol-text sm:text-lg">
        {recommendation.text}
      </p>
      {basedOnTitles.length > 0 && (
        <p className="mt-3 line-clamp-2 text-sm text-ol-muted">
          Berdasarkan {recommendation.basedOn.length} video teratas:{" "}
          {basedOnTitles.join(", ")}
        </p>
      )}
    </section>
  );
}
