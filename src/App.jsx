import { useState } from "react";
import Header from "./components/Header.jsx";
import LinkInput from "./components/LinkInput.jsx";
import NoticeList from "./components/NoticeList.jsx";
import RecommendationCard from "./components/RecommendationCard.jsx";
import ResultTable from "./components/ResultTable.jsx";
import SummaryCards from "./components/SummaryCards.jsx";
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
            <div className="mt-6 space-y-6">
              <NoticeList
                notices={tabs.long.result.notices}
                invalid={tabs.long.result.invalid}
              />
              {tabs.long.result.stats.count > 0 && (
                <>
                  <SummaryCards stats={tabs.long.result.stats} />
                  <RecommendationCard
                    recommendation={tabs.long.result.recommendation}
                  />
                </>
              )}
              {(tabs.long.result.rows.length > 0 ||
                tabs.long.result.missing.length > 0) && (
                <ResultTable
                  rows={tabs.long.result.rows}
                  missing={tabs.long.result.missing}
                />
              )}
            </div>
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
            <div className="mt-6 space-y-6">
              <NoticeList
                notices={tabs.shorts.result.notices}
                invalid={tabs.shorts.result.invalid}
              />
              {tabs.shorts.result.stats.count > 0 && (
                <>
                  <SummaryCards stats={tabs.shorts.result.stats} />
                  <RecommendationCard
                    recommendation={tabs.shorts.result.recommendation}
                  />
                </>
              )}
              {(tabs.shorts.result.rows.length > 0 ||
                tabs.shorts.result.missing.length > 0) && (
                <ResultTable
                  rows={tabs.shorts.result.rows}
                  missing={tabs.shorts.result.missing}
                />
              )}
            </div>
          )}
        </div>
      </section>
    </main>
  );
}

export default App;
