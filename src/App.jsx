import { useRef, useState } from "react";
import ActionButtons from "./components/ActionButtons.jsx";
import ChannelActions from "./components/ChannelActions.jsx";
import ChannelHeader from "./components/ChannelHeader.jsx";
import ChannelInput from "./components/ChannelInput.jsx";
import ConclusionPanel from "./components/ConclusionPanel.jsx";
import Header from "./components/Header.jsx";
import LinkInput from "./components/LinkInput.jsx";
import NoticeList from "./components/NoticeList.jsx";
import ProgressBar from "./components/ProgressBar.jsx";
import RecommendationCard from "./components/RecommendationCard.jsx";
import TypeSelector from "./components/TypeSelector.jsx";
import ResultTable from "./components/ResultTable.jsx";
import SummaryCards from "./components/SummaryCards.jsx";
import Tabs from "./components/Tabs.jsx";
import WindowSelector from "./components/WindowSelector.jsx";
import useChannelAnalysis from "./hooks/useChannelAnalysis.js";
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
  const channelAnalysis = useChannelAnalysis();
  const channelState = channelAnalysis.state;
  const channelBusy = ["resolving", "loading"].includes(channelState.status);
  const channelHasResults = ["success", "partial"].includes(
    channelState.status,
  );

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

  function renderChannelPanel() {
    const channel = channelState.channel;
    const analysis = channelAnalysis.analysis;

    return (
      <section
        id="channel-panel"
        role="tabpanel"
        aria-labelledby="channel-tab"
        tabIndex={0}
        hidden={activeTab !== "channel"}
        className="mt-6 min-h-32 space-y-5 rounded-xl border border-ol-border bg-ol-surface p-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ol-pink sm:p-5"
      >
        <div>
          <h2 className="text-sm font-semibold text-ol-muted">
            Analisis Mode Channel
          </h2>
          <p className="mt-1 text-sm text-ol-muted">
            Tarik video terbaru, lalu bandingkan performa Video Panjang dan
            Shorts secara terpisah.
          </p>
        </div>

        <ChannelInput
          input={channelState.input}
          limit={channelState.limit}
          channel={channel}
          isBusy={channelBusy}
          onInputChange={channelAnalysis.setInput}
          onLimitChange={channelAnalysis.setLimit}
          onAnalyze={channelAnalysis.analyze}
        />

        <ProgressBar
          status={channelState.status}
          progress={channelState.progress}
          requestedLimit={channelState.limit}
          onCancel={channelAnalysis.cancel}
        />

        {channelState.status === "idle" && channelState.input.trim() === "" && (
          <p
            role="status"
            className="rounded-lg bg-ol-surface-2 p-3 text-sm text-ol-muted"
          >
            Tempel link channel atau @handle untuk memulai analisis.
          </p>
        )}

        {channelState.status === "error" && (
          <div
            role="alert"
            aria-live="assertive"
            className="rounded-lg border border-ol-pink/50 bg-ol-pink/10 p-4"
          >
            <p className="text-sm text-ol-text">
              {getApiErrorMessage(channelState.errorCode)}
            </p>
            <button
              type="button"
              onClick={channelAnalysis.retry}
              className="mt-3 min-h-11 rounded-lg bg-ol-red-btn px-4 py-2 text-sm font-semibold text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ol-pink"
            >
              Coba lagi
            </button>
          </div>
        )}

        {channelState.status === "partial" && (
          <div
            role="status"
            aria-live="polite"
            className="rounded-lg border border-ol-yellow/40 bg-ol-yellow/10 p-4"
          >
            <p className="text-sm text-ol-text">
              {channelState.errorCode
                ? `Berhenti di ${channelState.progress.loaded} video karena error. Data yang berhasil tetap dianalisis. ${getApiErrorMessage(channelState.errorCode)}`
                : `Pengambilan dihentikan setelah ${channelState.progress.loaded} video. Data yang berhasil tetap dianalisis.`}
            </p>
            <button
              type="button"
              onClick={channelAnalysis.retry}
              className="mt-3 min-h-11 rounded-lg border border-ol-border bg-ol-surface px-4 py-2 text-sm font-semibold text-ol-text focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ol-pink"
            >
              Coba lagi
            </button>
          </div>
        )}

        {channel && <ChannelHeader channel={channel} />}

        {channel && (
          <div className="grid gap-4 rounded-lg border border-ol-border p-4 lg:grid-cols-[1.2fr_1fr]">
            <WindowSelector
              value={channelAnalysis.windowKey}
              onChange={channelAnalysis.setWindowKey}
              disabled={channelBusy}
            />
            <TypeSelector
              value={channelAnalysis.groupKey}
              onChange={channelAnalysis.setGroupKey}
              disabled={channelBusy}
            />
          </div>
        )}

        {channel && (
          <p className="text-xs leading-relaxed text-ol-muted">
            Shorts diperkirakan dari durasi video ≤180 detik. Video yang berumur
            kurang dari 7 hari masih berjalan: tetap terlihat, tetapi belum ikut
            hitungan median atau outlier.
          </p>
        )}

        {channelHasResults && channel && channelState.videos.length === 0 && (
          <p
            role="status"
            className="rounded-lg bg-ol-surface-2 p-4 text-sm text-ol-muted"
          >
            {channelAnalysis.skipped > 0
              ? `Tidak ada video yang bisa dianalisis. ${channelAnalysis.skipped} video dilewati karena mungkin private atau sudah dihapus.`
              : "Channel ini belum memiliki video yang bisa dianalisis."}
          </p>
        )}

        {channelHasResults &&
          channel &&
          channelState.videos.length > 0 &&
          analysis.stats.totalCount === 0 && (
            <p
              role="status"
              className="rounded-lg bg-ol-surface-2 p-4 text-sm text-ol-muted"
            >
              Tidak ada video pada kelompok/rentang ini.
            </p>
          )}

        {channelHasResults && channel && (
          <div className="space-y-5">
            {channelState.videos.length > 0 && analysis.stats.totalCount > 0 ? (
              <>
                <ConclusionPanel
                  analysis={analysis}
                  groupKey={channelAnalysis.groupKey}
                />
                <ResultTable rows={analysis.rows} missing={[]} channelMode />
              </>
            ) : null}
            <ChannelActions
              channel={channel}
              analysis={analysis}
              options={{
                windowKey: channelAnalysis.windowKey,
                groupKey: channelAnalysis.groupKey,
                loaded: channelState.videos.length,
                skipped: channelAnalysis.skipped,
                limit: channelState.limit,
              }}
            />
          </div>
        )}
      </section>
    );
  }

  return (
    <main className="mx-auto min-h-screen w-full max-w-200 px-4 py-8 sm:px-6 sm:py-10">
      <Header />
      <Tabs activeTab={activeTab} onTabChange={setActiveTab} />
      {renderTabPanel("long", "Analisis Long Video")}
      {renderTabPanel("shorts", "Analisis Shorts")}
      {renderChannelPanel()}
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
