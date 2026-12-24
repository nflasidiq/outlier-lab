import { useState } from "react";
import Header from "./components/Header.jsx";
import LinkInput from "./components/LinkInput.jsx";
import Tabs from "./components/Tabs.jsx";

function App() {
  const [activeTab, setActiveTab] = useState("long");
  const [rawTexts, setRawTexts] = useState({ long: "", shorts: "" });
  const [statusMessages, setStatusMessages] = useState({
    long: "",
    shorts: "",
  });

  function updateRawText(tab, rawText) {
    setRawTexts((current) => ({ ...current, [tab]: rawText }));
    setStatusMessages((current) => ({ ...current, [tab]: "" }));
  }

  function handleAnalyze(tab) {
    setStatusMessages((current) => ({
      ...current,
      [tab]: "Analisis akan disambungkan pada langkah berikutnya.",
    }));
  }

  return (
    <main className="mx-auto min-h-screen w-full max-w-200 px-4 py-8 sm:px-6 sm:py-10">
      <Header />
      <Tabs activeTab={activeTab} onTabChange={setActiveTab} />
      <section
        id="long-panel"
        role="tabpanel"
        aria-labelledby="long-tab"
        tabIndex={0}
        hidden={activeTab !== "long"}
        className="mt-6 min-h-32 rounded-xl border border-ol-border bg-ol-surface p-5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ol-pink"
      >
        <h2 className="text-sm font-semibold text-ol-muted">
          Analisis Long Video
        </h2>
        <div className="mt-4">
          <LinkInput
            tab="long"
            rawText={rawTexts.long}
            onRawTextChange={(rawText) => updateRawText("long", rawText)}
            onAnalyze={handleAnalyze}
            statusMessage={statusMessages.long}
          />
        </div>
      </section>
      <section
        id="shorts-panel"
        role="tabpanel"
        aria-labelledby="shorts-tab"
        tabIndex={0}
        hidden={activeTab !== "shorts"}
        className="mt-6 min-h-32 rounded-xl border border-ol-border bg-ol-surface p-5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ol-pink"
      >
        <h2 className="text-sm font-semibold text-ol-muted">Analisis Shorts</h2>
        <div className="mt-4">
          <LinkInput
            tab="shorts"
            rawText={rawTexts.shorts}
            onRawTextChange={(rawText) => updateRawText("shorts", rawText)}
            onAnalyze={handleAnalyze}
            statusMessage={statusMessages.shorts}
          />
        </div>
      </section>
    </main>
  );
}

export default App;
