const NUMBER_FORMATTER = new Intl.NumberFormat("id-ID");

function videoUrl(video) {
  return (
    video.url ??
    `https://www.youtube.com/watch?v=${encodeURIComponent(video.id)}`
  );
}

function CandidateList({ title, videos, emptyText }) {
  return (
    <div className="rounded-lg border border-ol-border bg-ol-surface-2 p-4">
      <h4 className="font-semibold text-ol-text">
        {title} <span className="text-ol-muted">({videos.length})</span>
      </h4>
      {videos.length > 0 ? (
        <ul className="mt-3 space-y-2">
          {videos.map((video) => (
            <li key={video.id}>
              <a
                href={videoUrl(video)}
                target="_blank"
                rel="noopener noreferrer"
                className="font-medium text-ol-text underline decoration-ol-border underline-offset-2 hover:text-ol-pink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ol-pink"
              >
                {video.title}
              </a>
              <p className="text-xs text-ol-muted">
                {NUMBER_FORMATTER.format(video.views)} views · skor{" "}
                {video.score === null ? "-" : `${video.score.toFixed(1)}x`}
              </p>
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-2 text-sm text-ol-muted">{emptyText}</p>
      )}
    </div>
  );
}

export default function RedoCandidates({ candidates }) {
  return (
    <section aria-label="Kandidat video" className="space-y-3">
      <p className="text-xs font-medium text-ol-yellow">
        {candidates.heuristicNotice}
      </p>
      {!candidates.improveTitleThumbnailAvailable && (
        <p className="text-sm text-ol-muted">
          Data likes tersedia pada kurang dari 50% video; kandidat perbaikan
          judul/thumbnail tidak ditampilkan.
        </p>
      )}
      <div className="grid gap-3 lg:grid-cols-2">
        <CandidateList
          title="Buat yang serupa"
          videos={candidates.makeSimilar}
          emptyText="Belum ada video dengan skor viral."
        />
        <CandidateList
          title="Perbaiki judul/thumbnail"
          videos={candidates.improveTitleThumbnail}
          emptyText="Belum ada kandidat yang memenuhi aturan."
        />
      </div>
    </section>
  );
}
