import { useMemo, useRef, useState } from "react";
import { CHANNEL_VIDEO_LIMITS, CHUNK_SIZE } from "../config/rules.js";
import { fetchChannel, fetchChannelVideos } from "../lib/api.js";
import {
  analyzeGroup,
  filterByWindow,
  splitByType,
} from "../lib/analyzeChannel.js";
import { parseChannelInput } from "../lib/parseChannel.js";

const INITIAL_STATE = {
  input: "",
  limit: 200,
  status: "idle",
  progress: { loaded: 0, total: 0 },
  channel: null,
  videos: [],
  errorCode: null,
};

const WINDOW_KEYS = new Set(["all", "12m", "6m", "90d"]);
const GROUP_KEYS = new Set(["long", "shorts"]);

function isAbortError(error) {
  return error?.name === "AbortError";
}

function getErrorCode(error) {
  return typeof error?.code === "string" ? error.code : "UPSTREAM_ERROR";
}

export default function useChannelAnalysis() {
  const [state, setState] = useState(INITIAL_STATE);
  const [windowKey, setWindowKeyState] = useState("all");
  const [groupKey, setGroupKeyState] = useState("long");
  const [skipped, setSkipped] = useState(0);
  const [analysisNow, setAnalysisNow] = useState(() => new Date());
  const controllerRef = useRef(null);
  const requestIdRef = useRef(0);
  const failedPageTokenRef = useRef(null);
  const hasFailedPageRef = useRef(false);
  const successfulPageCountRef = useRef(0);

  const analysis = useMemo(() => {
    const groups = splitByType(state.videos);
    const selectedVideos = filterByWindow(
      groups[groupKey],
      windowKey,
      analysisNow,
    );
    return analyzeGroup(selectedVideos, analysisNow);
  }, [state.videos, windowKey, groupKey, analysisNow]);

  function setInput(input) {
    setState((current) => ({
      ...current,
      input,
      status: current.status === "error" ? "idle" : current.status,
      errorCode: null,
    }));
  }

  function setLimit(limit) {
    setState((current) => ({
      ...current,
      limit,
      status: current.status === "error" ? "idle" : current.status,
      errorCode: null,
    }));
  }

  function changeWindowKey(nextWindowKey) {
    if (!WINDOW_KEYS.has(nextWindowKey)) {
      throw new RangeError("windowKey must be all, 12m, 6m, or 90d");
    }
    setWindowKeyState(nextWindowKey);
  }

  function changeGroupKey(nextGroupKey) {
    if (!GROUP_KEYS.has(nextGroupKey)) {
      throw new RangeError("groupKey must be long or shorts");
    }
    setGroupKeyState(nextGroupKey);
  }

  function clearController(controller) {
    if (controllerRef.current === controller) {
      controllerRef.current = null;
    }
  }

  function updateIfCurrent(requestId, updates) {
    if (requestId === requestIdRef.current) {
      setState((current) => ({ ...current, ...updates }));
    }
  }

  async function loadPages({
    channel,
    initialVideos,
    initialPageToken,
    limit,
    controller,
    signal,
    requestId,
  }) {
    let videos = [...initialVideos];
    const seenIds = new Set(videos.map((video) => video.id));
    let pageToken = initialPageToken;
    let shouldFetchPage = true;
    const maxPages = Math.ceil(limit / CHUNK_SIZE);

    while (
      shouldFetchPage &&
      videos.length < limit &&
      successfulPageCountRef.current < maxPages
    ) {
      if (signal.aborted) {
        updateIfCurrent(requestId, {
          status: videos.length > 0 ? "partial" : "idle",
          videos,
          errorCode: null,
          progress: { loaded: videos.length, total: channel.videoCount },
        });
        clearController(controller);
        return;
      }

      const requestPageToken = pageToken;
      failedPageTokenRef.current = requestPageToken;
      hasFailedPageRef.current = true;

      let page;
      try {
        page = await fetchChannelVideos(
          {
            playlistId: channel.uploadsPlaylistId,
            pageToken: requestPageToken,
          },
          signal,
        );
      } catch (error) {
        if (requestId !== requestIdRef.current) {
          return;
        }

        if (isAbortError(error)) {
          updateIfCurrent(requestId, {
            status: videos.length > 0 ? "partial" : "idle",
            videos,
            errorCode: null,
            progress: { loaded: videos.length, total: channel.videoCount },
          });
        } else {
          updateIfCurrent(requestId, {
            status: videos.length > 0 ? "partial" : "error",
            videos,
            errorCode: getErrorCode(error),
            progress: { loaded: videos.length, total: channel.videoCount },
          });
        }

        clearController(controller);
        return;
      }

      if (requestId !== requestIdRef.current) {
        return;
      }

      successfulPageCountRef.current += 1;
      pageToken = page.nextPageToken;
      shouldFetchPage = pageToken !== null;
      failedPageTokenRef.current = pageToken;
      hasFailedPageRef.current = pageToken !== null;
      setSkipped((current) => current + page.skipped);

      for (const video of page.items) {
        if (
          typeof video?.id === "string" &&
          !seenIds.has(video.id) &&
          videos.length < limit
        ) {
          seenIds.add(video.id);
          videos.push(video);
        }
      }

      updateIfCurrent(requestId, {
        status: "loading",
        channel,
        videos,
        errorCode: null,
        progress: { loaded: videos.length, total: channel.videoCount },
      });

      if (signal.aborted) {
        updateIfCurrent(requestId, {
          status:
            pageToken === null
              ? "success"
              : videos.length > 0
                ? "partial"
                : "idle",
          errorCode: null,
        });
        clearController(controller);
        return;
      }

      if (
        pageToken === null ||
        videos.length >= limit ||
        successfulPageCountRef.current >= maxPages
      ) {
        break;
      }
    }

    if (requestId === requestIdRef.current) {
      updateIfCurrent(requestId, {
        status: "success",
        channel,
        videos,
        errorCode: null,
        progress: { loaded: videos.length, total: channel.videoCount },
      });
      failedPageTokenRef.current = null;
      hasFailedPageRef.current = false;
    }
    clearController(controller);
  }

  async function analyze() {
    controllerRef.current?.abort();
    const controller = new AbortController();
    controllerRef.current = controller;
    const requestId = requestIdRef.current + 1;
    requestIdRef.current = requestId;
    failedPageTokenRef.current = null;
    hasFailedPageRef.current = false;
    successfulPageCountRef.current = 0;
    setAnalysisNow(new Date());
    setSkipped(0);
    setState((current) => ({
      ...current,
      status: "resolving",
      progress: { loaded: 0, total: 0 },
      channel: null,
      videos: [],
      errorCode: null,
    }));

    const parsed = parseChannelInput(state.input);
    if ("error" in parsed) {
      updateIfCurrent(requestId, {
        status: "error",
        errorCode: parsed.error,
      });
      clearController(controller);
      return;
    }

    if (!CHANNEL_VIDEO_LIMITS.includes(state.limit)) {
      updateIfCurrent(requestId, {
        status: "error",
        errorCode: "INVALID_PARAMS",
      });
      clearController(controller);
      return;
    }

    try {
      const channel = await fetchChannel(parsed, controller.signal);
      if (controller.signal.aborted) {
        updateIfCurrent(requestId, {
          status: "idle",
          channel: null,
          errorCode: null,
        });
        clearController(controller);
        return;
      }

      updateIfCurrent(requestId, {
        status: "loading",
        channel,
        progress: { loaded: 0, total: channel.videoCount },
      });

      await loadPages({
        channel,
        initialVideos: [],
        initialPageToken: null,
        limit: state.limit,
        controller,
        signal: controller.signal,
        requestId,
      });
    } catch (error) {
      if (requestId !== requestIdRef.current) {
        return;
      }

      updateIfCurrent(requestId, {
        status: isAbortError(error) ? "idle" : "error",
        errorCode: isAbortError(error) ? null : getErrorCode(error),
      });
      clearController(controller);
    }
  }

  function cancel() {
    controllerRef.current?.abort();
  }

  async function retry() {
    if (!state.channel) {
      await analyze();
      return;
    }
    if (!hasFailedPageRef.current) {
      return;
    }

    controllerRef.current?.abort();
    const controller = new AbortController();
    controllerRef.current = controller;
    const requestId = requestIdRef.current + 1;
    requestIdRef.current = requestId;
    const pageToken = failedPageTokenRef.current;
    updateIfCurrent(requestId, {
      status: "loading",
      errorCode: null,
    });

    await loadPages({
      channel: state.channel,
      initialVideos: state.videos,
      initialPageToken: pageToken,
      limit: state.limit,
      controller,
      signal: controller.signal,
      requestId,
    });
  }

  function reset() {
    controllerRef.current?.abort();
    controllerRef.current = null;
    requestIdRef.current += 1;
    failedPageTokenRef.current = null;
    hasFailedPageRef.current = false;
    successfulPageCountRef.current = 0;
    setAnalysisNow(new Date());
    setSkipped(0);
    setState({ ...INITIAL_STATE, progress: { ...INITIAL_STATE.progress } });
    setWindowKeyState("all");
    setGroupKeyState("long");
  }

  return {
    state,
    setInput,
    setLimit,
    windowKey,
    setWindowKey: changeWindowKey,
    groupKey,
    setGroupKey: changeGroupKey,
    analysis,
    skipped,
    analyze,
    cancel,
    retry,
    reset,
  };
}
