import { useState } from "react";
import Header from "./components/Header.jsx";
import LinkInput from "./components/LinkInput.jsx";
import Tabs from "./components/Tabs.jsx";
import { getApiErrorMessage } from "./lib/api.js";
import useAnalysis from "./hooks/useAnalysis.js";

function App() {
  const [activeTab, setActiveTab] = useState("long");
  const { tabs, setRawText, analyze } = useAnalysis();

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
            rawText={tabs.long.rawText}
            onRawTextChange={(rawText) => setRawText("long", rawText)}
            onAnalyze={analyze}
            isLoading={tabs.long.status === "loading"}
            statusMessage={
              tabs.long.inputError ||
              (tabs.long.errorCode
                ? getApiErrorMessage(tabs.long.errorCode)
                : "")
            }
          />
          {tabs.long.result && (
            <pre className="mt-6 overflow-x-auto rounded-lg bg-ol-bg p-4 text-xs text-ol-text">
              {JSON.stringify(tabs.long.result, null, 2)}
            </pre>
          )}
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
            rawText={tabs.shorts.rawText}
            onRawTextChange={(rawText) => setRawText("shorts", rawText)}
            onAnalyze={analyze}
            isLoading={tabs.shorts.status === "loading"}
            statusMessage={
              tabs.shorts.inputError ||
              (tabs.shorts.errorCode
                ? getApiErrorMessage(tabs.shorts.errorCode)
                : "")
            }
          />
          {tabs.shorts.result && (
            <pre className="mt-6 overflow-x-auto rounded-lg bg-ol-bg p-4 text-xs text-ol-text">
              {JSON.stringify(tabs.shorts.result, null, 2)}
            </pre>
          )}
        </div>
      </section>
    </main>
  );
}

export default App;
