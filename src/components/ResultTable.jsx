import { useState } from "react";
import { sortVideos } from "../lib/sortVideos.js";
import Badge from "./Badge.jsx";

const DATE_FORMATTER = new Intl.DateTimeFormat("id-ID", {
  day: "2-digit",
  month: "short",
  year: "numeric",
});
const NUMBER_FORMATTER = new Intl.NumberFormat("id-ID");

const SORT_COLUMNS = [
  { key: "publishedAt", label: "Tanggal" },
  { key: "views", label: "Views" },
  { key: "score", label: "Skor" },
];

function formatDate(value) {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "-" : DATE_FORMATTER.format(date);
}

export default function ResultTable({ rows, missing }) {
  const [sortKey, setSortKey] = useState("score");
  const [direction, setDirection] = useState("desc");
  const sortedRows = sortVideos(rows, sortKey, direction);

  function changeSort(nextKey) {
    if (nextKey === sortKey) {
      setDirection((current) => (current === "desc" ? "asc" : "desc"));
      return;
    }

    setSortKey(nextKey);
    setDirection("desc");
  }

  return (
    <section aria-label="Daftar hasil video">
      <h2 className="mb-3 text-sm font-semibold text-ol-muted">Hasil video</h2>
      <div className="overflow-x-auto rounded-xl border border-ol-border">
        <table className="w-full min-w-[700px] border-collapse text-left text-sm">
          <thead className="bg-ol-surface-2 text-xs uppercase text-ol-muted">
            <tr>
              <th scope="col" className="px-3 py-3 font-semibold">
                #
              </th>
              <th scope="col" className="px-3 py-3 font-semibold">
                Video
              </th>
              {SORT_COLUMNS.map((column) => (
                <th
                  key={column.key}
                  scope="col"
                  aria-sort={
                    sortKey === column.key
                      ? direction === "asc"
                        ? "ascending"
                        : "descending"
                      : "none"
                  }
                  className={`px-3 py-3 font-semibold ${
                    column.key === "publishedAt" ? "hidden sm:table-cell" : ""
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => changeSort(column.key)}
                    className="inline-flex items-center gap-1 rounded focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ol-pink"
                  >
                    {column.label}
                    {sortKey === column.key && (
                      <span aria-hidden="true">
                        {direction === "desc" ? "▼" : "▲"}
                      </span>
                    )}
                  </button>
                </th>
              ))}
              <th scope="col" className="px-3 py-3 font-semibold">
                Label
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-ol-border bg-ol-surface">
            {sortedRows.map((video, index) => (
              <tr
                key={video.id}
                className="transition-colors hover:bg-ol-surface-2"
              >
                <td className="px-3 py-3 text-ol-muted">{index + 1}</td>
                <td className="max-w-72 px-3 py-3">
                  <div className="flex items-center gap-3">
                    {video.thumbnail ? (
                      <img
                        src={video.thumbnail}
                        alt=""
                        className="h-9 w-16 shrink-0 rounded object-cover"
                      />
                    ) : (
                      <span
                        aria-hidden="true"
                        className="grid h-9 w-16 shrink-0 place-items-center rounded bg-ol-surface-2 text-ol-muted"
                      >
                        ▷
                      </span>
                    )}
                    <div className="min-w-0">
                      <a
                        href={video.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        title={video.title}
                        className="line-clamp-2 font-medium text-ol-text hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ol-pink"
                      >
                        {video.title}
                      </a>
                      {video.warnings.length > 0 && (
                        <span
                          title="Kemungkinan salah tab"
                          className="mt-1 inline-block text-xs text-ol-yellow"
                        >
                          <span aria-hidden="true">⚠️ </span>
                          Kemungkinan salah tab
                        </span>
                      )}
                    </div>
                  </div>
                </td>
                <td className="hidden whitespace-nowrap px-3 py-3 text-ol-muted sm:table-cell">
                  {formatDate(video.publishedAt)}
                </td>
                <td className="whitespace-nowrap px-3 py-3 tabular-nums text-ol-text">
                  {NUMBER_FORMATTER.format(video.views)}
                </td>
                <td className="whitespace-nowrap px-3 py-3 tabular-nums text-ol-text">
                  {video.score === null ? "-" : `${video.score.toFixed(1)}x`}
                </td>
                <td className="px-3 py-3">
                  <Badge label={video.label} />
                </td>
              </tr>
            ))}
            {missing.map((video) => (
              <tr
                key={`missing-${video.id}`}
                className="bg-ol-bg/70 text-sm text-ol-muted"
              >
                <td className="px-3 py-3">-</td>
                <td colSpan={5} className="px-3 py-3">
                  <a
                    href={video.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mr-2 break-all text-ol-muted underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ol-pink"
                  >
                    {video.url}
                  </a>
                  <span>
                    Link ini tidak bisa ditarik, mungkin private atau dihapus.
                  </span>
                </td>
              </tr>
            ))}
            {sortedRows.length === 0 && missing.length === 0 && (
              <tr>
                <td colSpan={6} className="px-3 py-6 text-center text-ol-muted">
                  Belum ada video yang bisa ditampilkan.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
}
