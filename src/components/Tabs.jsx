import { useRef } from "react";

const TABS = [
  { id: "long", label: "LONG VIDEO", shortLabel: "LONG", icon: "📺" },
  { id: "shorts", label: "SHORTS VIDEO", shortLabel: "SHORTS", icon: "📱" },
  { id: "channel", label: "CHANNEL", shortLabel: "CHANNEL", icon: "🎬" },
];

export default function Tabs({ activeTab, onTabChange }) {
  const tabRefs = useRef({});

  function handleKeyDown(event, tabIndex) {
    let nextIndex;

    if (event.key === "ArrowRight") {
      nextIndex = (tabIndex + 1) % TABS.length;
    } else if (event.key === "ArrowLeft") {
      nextIndex = (tabIndex - 1 + TABS.length) % TABS.length;
    } else if (event.key === "Home") {
      nextIndex = 0;
    } else if (event.key === "End") {
      nextIndex = TABS.length - 1;
    } else {
      return;
    }

    event.preventDefault();
    const nextTab = TABS[nextIndex];
    onTabChange(nextTab.id);
    tabRefs.current[nextTab.id]?.focus();
  }

  return (
    <div
      className="grid grid-cols-3 gap-2 rounded-xl border border-ol-border bg-ol-surface p-2"
      role="tablist"
      aria-label="Pilih mode analisis"
    >
      {TABS.map((tab, index) => {
        const isActive = activeTab === tab.id;

        return (
          <button
            key={tab.id}
            id={`${tab.id}-tab`}
            type="button"
            role="tab"
            aria-selected={isActive}
            aria-controls={`${tab.id}-panel`}
            tabIndex={isActive ? 0 : -1}
            onClick={() => onTabChange(tab.id)}
            onKeyDown={(event) => handleKeyDown(event, index)}
            ref={(element) => {
              tabRefs.current[tab.id] = element;
            }}
            className={`min-h-12 rounded-lg px-3 py-2 text-sm font-bold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ol-pink ${
              isActive
                ? "bg-ol-red-btn text-white"
                : "bg-ol-surface text-ol-muted hover:bg-ol-surface-2 hover:text-ol-text"
            }`}
          >
            <span aria-hidden="true">{tab.icon} </span>
            <span className="hidden sm:inline">{tab.label}</span>
            <span className="sm:hidden">{tab.shortLabel}</span>
          </button>
        );
      })}
    </div>
  );
}
