export default function NoticeList({ notices, invalid }) {
  if (notices.length === 0 && invalid.length === 0) {
    return null;
  }

  return (
    <section aria-label="Pemberitahuan analisis" className="space-y-3">
      {notices.length > 0 && (
        <ul className="space-y-2">
          {notices.map((notice, index) => (
            <li
              key={`${notice.text}-${index}`}
              className={`flex gap-2 rounded-lg border p-3 text-sm ${
                notice.level === "info"
                  ? "border-ol-border bg-ol-surface text-ol-muted"
                  : "border-ol-yellow/40 bg-ol-yellow/10 text-ol-yellow"
              }`}
            >
              <span aria-hidden="true">
                {notice.level === "info" ? "ℹ️" : "⚠️"}
              </span>
              <span>{notice.text}</span>
            </li>
          ))}
        </ul>
      )}
      {invalid.length > 0 && (
        <details className="rounded-lg border border-ol-border bg-ol-surface p-3 text-sm">
          <summary className="cursor-pointer font-medium text-ol-text focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ol-pink">
            Lihat {invalid.length} link bermasalah
          </summary>
          <ul className="mt-3 space-y-2">
            {invalid.map((item, index) => (
              <li
                key={`${item.line}-${index}`}
                className="break-all text-ol-muted"
              >
                <span className="block text-ol-text">{item.line}</span>
                <span>{item.reason}</span>
              </li>
            ))}
          </ul>
        </details>
      )}
    </section>
  );
}
