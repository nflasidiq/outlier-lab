import { useRef, useState } from "react";
import ActionButtons from "./components/ActionButtons.jsx";
import Header from "./components/Header.jsx";
import LinkInput from "./components/LinkInput.jsx";
import NoticeList from "./components/NoticeList.jsx";
import RecommendationCard from "./components/RecommendationCard.jsx";
import ResultTable from "./components/ResultTable.jsx";
import SummaryCards from "./components/SummaryCards.jsx";
import Tabs from "./components/Tabs.jsx";
import useAnalysis from "./hooks/useAnalysis.js";
import { getApiErrorMessage } from "./lib/api.js";

function LoadingState() {
  return (
    <div
      role="status"
      aria-live="polite"
      aria-busy="true"
      className="mt-6 space-y-4"
    >
      <p className="text-sm text-ol-muted">Memuat data...</p>
      <div className="grid grid-cols-2 gap-3">
        {Array.from({ length: 4 }, (_, index) => (
          <div
            key={index}
            className="h-24 rounded-xl bg-ol-surface-2 motion-safe:animate-pulse"
          />
        ))}
      </div>
      <div className="h-40 rounded-xl bg-ol-surface-2 motion-safe:animate-pulse" />
    </div>
  );
}

function App() {
  const [activeTab, setActiveTab] = useState("long");
  const textareaRefs = useRef({});
  const { tabs, setRawText, analyze, reset } = useAnalysis();

  function renderTabPanel(tab, title) {
    const tabState = tabs[tab];
    const result = tabState.result;
    const hasRows = result?.rows.length > 0;
    const hasMissing = result?.missing.length > 0;

    return (
      <section
        key={tab}
        id={`${tab}-panel`}
        role="tabpanel"
        aria-labelledby={`${tab}-tab`}
        tabIndex={0}
        hidden={activeTab !== tab}
        className="mt-6 min-h-32 rounded-xl border border-ol-border bg-ol-surface p-5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ol-pink"
      >
        <h2 className="text-sm font-semibold text-ol-muted">{title}</h2>
        <div className="mt-4">
          <LinkInput
            tab={tab}
            rawText={tabState.rawText}
            onRawTextChange={(rawText) => setRawText(tab, rawText)}
            onAnalyze={analyze}
            isLoading={tabState.status === "loading"}
            statusMessage={tabState.inputError}
            textareaRef={(element) => {
              textareaRefs.current[tab] = element;
            }}
          />

          {tabState.status === "error" && (
            <div
              role="alert"
              className="mt-6 rounded-lg border border-ol-pink/50 bg-ol-pink/10 p-4"
            >
              <p className="text-sm text-ol-text">
                {getApiErrorMessage(tabState.errorCode)}
              </p>
              <button
                type="button"
                onClick={() => analyze(tab)}
                className="mt-3 rounded-lg bg-ol-red-btn px-4 py-2 text-sm font-semibold text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ol-pink"
              >
                Coba lagi
              </button>
            </div>
          )}

          {tabState.status === "loading" && <LoadingState />}

          {result && (
            <div className="mt-6 space-y-6">
              <NoticeList notices={result.notices} invalid={result.invalid} />
              {result.stats.count > 0 && (
                <>
                  <SummaryCards stats={result.stats} />
                  <RecommendationCard recommendation={result.recommendation} />
                </>
              )}
              {result.stats.count === 0 && hasMissing && (
                <p role="status" className="text-sm text-ol-muted">
                  Semua video tidak bisa ditarik. Mungkin private atau sudah
                  dihapus.
                </p>
              )}
              {(hasRows || hasMissing) && (
                <ResultTable rows={result.rows} missing={result.missing} />
              )}
              {tabState.status === "success" && (hasRows || hasMissing) && (
                <ActionButtons
                  tab={tab}
                  result={result}
                  onCheckAgain={() => textareaRefs.current[tab]?.focus()}
                  onReset={() => reset(tab)}
                />
              )}
            </div>
          )}
        </div>
      </section>
    );
  }

  return (
    <main className="mx-auto min-h-screen w-full max-w-200 px-4 py-8 sm:px-6 sm:py-10">
      <Header />
      <Tabs activeTab={activeTab} onTabChange={setActiveTab} />
      {renderTabPanel("long", "Analisis Long Video")}
      {renderTabPanel("shorts", "Analisis Shorts")}
      <details className="mt-8 rounded-xl border border-ol-border bg-ol-surface p-4">
        <summary className="cursor-pointer font-semibold text-ol-text focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ol-pink">
          Cara membaca hasil
        </summary>
        <ul className="mt-3 list-disc space-y-2 pl-5 text-sm text-ol-muted">
          <li>
            Median dihitung dari link yang kamu tempel. Untuk hasil yang lebih
            bermakna, pilih video dari channel yang sama.
          </li>
          <li>
            Video lama punya keuntungan views; perhatikan tanggal upload saat
            membandingkan hasil.
          </li>
          <li>
            Kalau video yang berhasil ditarik kurang dari 5, hasilnya kurang
            andal.
          </li>
        </ul>
      </details>
      <footer className="mt-8 border-t border-ol-border pt-5 text-center text-xs text-ol-muted">
        <p>Dibuat oleh Naufal Asidiq • Data dari YouTube Data API v3</p>
        <a
          href="https://github.com/nflasidiq/outlier-lab"
          target="_blank"
          rel="noopener noreferrer"
          className="mt-2 inline-block underline hover:text-ol-text focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ol-pink"
        >
          GitHub
        </a>
        <p className="mt-1">Portofolio pribadi segera ditambahkan.</p>
      </footer>
    </main>
  );
}

export default App;
