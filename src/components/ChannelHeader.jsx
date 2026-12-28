const NUMBER_FORMATTER = new Intl.NumberFormat("id-ID");

export default function ChannelHeader({ channel }) {
  const subscriberCount =
    channel.subscribers === null || channel.subscribers === undefined
      ? "-"
      : NUMBER_FORMATTER.format(channel.subscribers);

  return (
    <section
      aria-label="Informasi channel"
      className="flex min-w-0 items-center gap-4 rounded-xl border border-ol-border bg-ol-surface-2 p-4"
    >
      {channel.thumbnail ? (
        <img
          src={channel.thumbnail}
          alt=""
          className="h-14 w-14 shrink-0 rounded-full object-cover"
        />
      ) : (
        <span
          aria-hidden="true"
          className="grid h-14 w-14 shrink-0 place-items-center rounded-full bg-ol-surface text-xl text-ol-muted"
        >
          ▶
        </span>
      )}
      <div className="min-w-0">
        <h2 className="truncate text-base font-bold text-ol-text">
          {channel.title}
        </h2>
        <p className="mt-1 wrap-break-word text-sm text-ol-muted">
          {channel.handle ? `${channel.handle} · ` : ""}
          {NUMBER_FORMATTER.format(channel.videoCount)} video ·{" "}
          {subscriberCount} subscriber
        </p>
      </div>
    </section>
  );
}
