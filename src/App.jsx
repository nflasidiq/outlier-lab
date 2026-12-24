import { useState } from "react";
import Header from "./components/Header.jsx";
import Tabs from "./components/Tabs.jsx";

function App() {
  const [activeTab, setActiveTab] = useState("long");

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
      </section>
    </main>
  );
}

export default App;
