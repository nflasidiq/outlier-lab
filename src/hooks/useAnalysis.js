import { useState } from "react";
import { MAX_LINKS } from "../config/rules.js";
import { fetchVideos } from "../lib/api.js";
import { buildAnalysisResult } from "../lib/buildAnalysisResult.js";
import { parseLinks } from "../lib/parseLinks.js";

const EMPTY_TAB_STATE = {
  rawText: "",
  status: "idle",
  result: null,
  errorCode: null,
  inputError: "",
};

function createInitialState() {
  return {
    long: { ...EMPTY_TAB_STATE },
    shorts: { ...EMPTY_TAB_STATE },
  };
}

export default function useAnalysis() {
  const [tabs, setTabs] = useState(createInitialState);

  function setRawText(tab, rawText) {
    setTabs((current) => ({
      ...current,
      [tab]: {
        ...current[tab],
        rawText,
        status: current[tab].status === "error" ? "idle" : current[tab].status,
        errorCode: null,
        inputError: "",
      },
    }));
  }

  async function analyze(tab) {
    const currentTab = tabs[tab];
    const parsed = parseLinks(currentTab.rawText);

    if (parsed.valid.length === 0) {
      const result = buildAnalysisResult({
        validLinks: [],
        invalidLinks: parsed.invalid,
        duplicatesRemoved: parsed.duplicatesRemoved,
        truncatedCount: 0,
        apiResult: { items: [], missingIds: [] },
        tab,
      });

      setTabs((current) => ({
        ...current,
        [tab]: {
          ...current[tab],
          status: "idle",
          result,
          errorCode: null,
          inputError: "Belum ada link YouTube yang valid. Cek lagi ya.",
        },
      }));
      return;
    }

    const validLinks = parsed.valid.slice(0, MAX_LINKS);
    const truncatedCount = Math.max(0, parsed.valid.length - validLinks.length);

    setTabs((current) => ({
      ...current,
      [tab]: {
        ...current[tab],
        status: "loading",
        result: null,
        errorCode: null,
        inputError: "",
      },
    }));

    try {
      const apiResult = await fetchVideos(validLinks.map((link) => link.id));
      const result = buildAnalysisResult({
        validLinks,
        invalidLinks: parsed.invalid,
        duplicatesRemoved: parsed.duplicatesRemoved,
        truncatedCount,
        apiResult,
        tab,
      });

      setTabs((current) => ({
        ...current,
        [tab]: {
          ...current[tab],
          status: "success",
          result,
          errorCode: null,
          inputError: "",
        },
      }));
    } catch (error) {
      setTabs((current) => ({
        ...current,
        [tab]: {
          ...current[tab],
          status: "error",
          result: null,
          errorCode:
            typeof error?.code === "string" ? error.code : "UNKNOWN_ERROR",
          inputError: "",
        },
      }));
    }
  }

  function reset(tab) {
    setTabs((current) => ({
      ...current,
      [tab]: { ...EMPTY_TAB_STATE },
    }));
  }

  return { tabs, setRawText, analyze, reset };
}
