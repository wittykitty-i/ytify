// Reliable browser-side YouTube & YouTube Music audio engine for YTSongX.
// Mounts a visible, sleek, collapsible 16:9 YouTube player inside #ytx-yt-player-slot
// with proper autoplay permissions, player-state polling, stall recovery, and
// exact error reporting so podcasts and YouTube tracks never hang forever.

interface YTPlayerInstance {
  loadVideoById(id: string, startSeconds?: number): void;
  cueVideoById?(id: string, startSeconds?: number): void;
  playVideo(): void;
  pauseVideo(): void;
  stopVideo(): void;
  destroy?: () => void;
  seekTo(seconds: number, allowSeekAhead?: boolean): void;
  setVolume(volume: number): void;
  mute(): void;
  unMute(): void;
  setPlaybackRate(rate: number): void;
  getCurrentTime(): number;
  getDuration(): number;
  getPlayerState?: () => number;
  getIframe?: () => HTMLIFrameElement;
  getVideoData?: () => { title?: string; author?: string; video_id?: string };
}

export interface YtEngineCallbacks {
  onState: (state: "playing" | "paused" | "buffering" | "ended") => void;
  onProgress: (currentTime: number, duration: number) => void;
  onError: (code: number) => void;
  onStalled?: () => void;
  onVisibility?: (visible: boolean) => void;
}

const YT_ID_RE = /^[a-zA-Z0-9_-]{11}$/;

let ytPlayer: YTPlayerInstance | null = null;
let readyPromise: Promise<YTPlayerInstance> | null = null;
let apiLoadPromise: Promise<void> | null = null;
let engineActive = false;
let currentVideoId = "";
let tickTimer: number | null = null;
let retryTimer: number | null = null;
let stallTimer: number | null = null;
let desiredVolume = 0.9;
let desiredMuted = false;
let desiredRate = 1;
let callbacks: YtEngineCallbacks | null = null;
let directIframeFallback = false;
let lastObservedTime = -1;
let hasStartedPlaying = false;
let lastReportedState: "playing" | "paused" | "buffering" | "ended" | "" = "";

export function setYtEngineCallbacks(cb: YtEngineCallbacks) {
  callbacks = cb;
}

export function isYtEngineActive(): boolean {
  return engineActive;
}

function clearTimers() {
  if (tickTimer !== null) {
    clearInterval(tickTimer);
    tickTimer = null;
  }
  if (retryTimer !== null) {
    clearTimeout(retryTimer);
    retryTimer = null;
  }
  if (stallTimer !== null) {
    clearTimeout(stallTimer);
    stallTimer = null;
  }
}

function clearStallTimers() {
  if (retryTimer !== null) {
    clearTimeout(retryTimer);
    retryTimer = null;
  }
  if (stallTimer !== null) {
    clearTimeout(stallTimer);
    stallTimer = null;
  }
}

function reportState(next: "playing" | "paused" | "buffering" | "ended") {
  if (next === "playing") {
    hasStartedPlaying = true;
    clearStallTimers();
  }
  if (lastReportedState === next) return;
  lastReportedState = next;
  callbacks?.onState(next);
}

function armStartupWatchdog(videoId: string) {
  clearStallTimers();
  // First gentle retry at 4.5s if still stuck unstarted/buffering at 0:00.
  retryTimer = window.setTimeout(() => {
    if (!engineActive || currentVideoId !== videoId || hasStartedPlaying) return;
    if (directIframeFallback) return;
    try {
      ytPlayer?.playVideo();
    } catch {
      // Ignore transient player state errors.
    }
  }, 4500);

  // Stop infinite spinner at 10s and let user retry or click directly inside the dock.
  stallTimer = window.setTimeout(() => {
    if (!engineActive || currentVideoId !== videoId || hasStartedPlaying) return;
    if (directIframeFallback) return;
    callbacks?.onStalled?.();
  }, 10000);
}

function startTick() {
  if (tickTimer !== null) clearInterval(tickTimer);
  tickTimer = window.setInterval(() => {
    if (!engineActive || !ytPlayer || directIframeFallback) return;
    try {
      const t = ytPlayer.getCurrentTime() || 0;
      const d = ytPlayer.getDuration() || 0;
      callbacks?.onProgress(t, Number.isFinite(d) && d > 0 ? Math.floor(d) : 0);

      // Sync state via polling as a safeguard in case a postMessage event was
      // missed or delayed inside a cross-origin preview iframe.
      const ps = ytPlayer.getPlayerState?.();
      if (ps === 1 || (lastObservedTime >= 0 && t > lastObservedTime + 0.08)) {
        if (lastReportedState !== "playing") {
          applyAudioPrefs(ytPlayer);
          reportState("playing");
        }
      } else if (ps === 2) {
        reportState("paused");
      } else if (ps === 0) {
        reportState("ended");
      }
      lastObservedTime = t;
    } catch {
      // Ignore transient iframe timing errors.
    }
  }, 300);
}

function getSlotElement(): HTMLElement {
  const slot = document.getElementById("ytx-yt-player-slot");
  if (slot) return slot;

  let fallback = document.getElementById("ytx-yt-audio-host");
  if (!fallback) {
    fallback = document.createElement("div");
    fallback.id = "ytx-yt-audio-host";
    fallback.style.position = "fixed";
    fallback.style.right = "16px";
    fallback.style.bottom = "88px";
    fallback.style.width = "296px";
    fallback.style.height = "166px";
    fallback.style.borderRadius = "14px";
    fallback.style.overflow = "hidden";
    fallback.style.boxShadow = "0 16px 40px rgba(16,16,32,0.22)";
    fallback.style.zIndex = "60";
    fallback.style.background = "#0e0e18";
    document.body.appendChild(fallback);
  }
  return fallback;
}

function patchIframeAttributes(iframe: HTMLIFrameElement | null | undefined) {
  if (!iframe) return;
  iframe.setAttribute(
    "allow",
    "autoplay; encrypted-media; picture-in-picture; fullscreen; clipboard-write",
  );
  iframe.setAttribute("allowfullscreen", "true");
  iframe.setAttribute("referrerpolicy", "strict-origin-when-cross-origin");
  iframe.style.width = "100%";
  iframe.style.height = "100%";
  iframe.style.border = "0";
  iframe.style.display = "block";
}

export function preloadYtApi(): Promise<void> {
  if ((window as any).YT?.Player) return Promise.resolve();
  if (apiLoadPromise) return apiLoadPromise;

  apiLoadPromise = new Promise<void>((resolve, reject) => {
    const existing = document.querySelector(
      'script[src="https://www.youtube.com/iframe_api"]',
    );
    const prev = (window as any).onYouTubeIframeAPIReady;
    const timeout = window.setTimeout(() => {
      apiLoadPromise = null;
      reject(new Error("YouTube engine timeout"));
    }, 12000);

    (window as any).onYouTubeIframeAPIReady = () => {
      clearTimeout(timeout);
      if (typeof prev === "function") prev();
      resolve();
    };

    if (!existing) {
      const script = document.createElement("script");
      script.src = "https://www.youtube.com/iframe_api";
      script.async = true;
      script.onerror = () => {
        clearTimeout(timeout);
        apiLoadPromise = null;
        reject(new Error("Failed to load YouTube engine"));
      };
      document.head.appendChild(script);
    } else if ((window as any).YT?.Player) {
      clearTimeout(timeout);
      resolve();
    }
  });

  return apiLoadPromise;
}

function applyAudioPrefs(p: YTPlayerInstance) {
  try {
    if (desiredMuted || desiredVolume <= 0) {
      p.mute();
    } else {
      p.unMute();
      p.setVolume(Math.round(Math.max(0, Math.min(1, desiredVolume)) * 100));
    }
    p.setPlaybackRate(desiredRate);
  } catch {
    // Ignore before player is ready.
  }
}

function mountDirectIframeFallback(videoId: string, nocookie = false): boolean {
  clearStallTimers();
  const host = nocookie
    ? "https://www.youtube-nocookie.com"
    : "https://www.youtube.com";
  const slot = getSlotElement();
  slot.innerHTML = "";
  const iframe = document.createElement("iframe");
  iframe.src = `${host}/embed/${encodeURIComponent(videoId)}?autoplay=1&playsinline=1&rel=0&modestbranding=1&cc_load_policy=0`;
  iframe.title = "YouTube Audio Player";
  patchIframeAttributes(iframe);
  slot.appendChild(iframe);
  directIframeFallback = true;
  callbacks?.onVisibility?.(true);
  // Direct iframe cannot report exact state without JS API; stop spinner so the
  // user can interact smoothly with the embedded YouTube controls.
  reportState("paused");
  return true;
}

function destroyPlayerInstance() {
  clearTimers();
  try {
    ytPlayer?.destroy?.();
  } catch {
    // Ignore.
  }
  ytPlayer = null;
  readyPromise = null;
  directIframeFallback = false;
  const slot = document.getElementById("ytx-yt-player-slot");
  if (slot) slot.innerHTML = "";
}

function ensurePlayer(
  initialVideoId: string,
): Promise<{ player: YTPlayerInstance; created: boolean }> {
  if (readyPromise) {
    return readyPromise.then((player) => ({ player, created: false }));
  }

  const didCreate = true;
  readyPromise = preloadYtApi()
    .then(
      () =>
        new Promise<YTPlayerInstance>((resolve, reject) => {
          const slot = getSlotElement();
          slot.innerHTML = "";
          const mount = document.createElement("div");
          mount.id = "ytx-yt-player-inner";
          slot.appendChild(mount);

          const timeout = window.setTimeout(() => {
            reject(new Error("YouTube player init timeout"));
          }, 12000);

          const YTGlobal = (window as any).YT;
          const vars: Record<string, string | number> = {
            autoplay: 1,
            cc_load_policy: 0,
            controls: 1,
            disablekb: 0,
            enablejsapi: 1,
            fs: 1,
            iv_load_policy: 3,
            modestbranding: 1,
            playsinline: 1,
            rel: 0,
          };
          if (window.location.origin.startsWith("http")) {
            vars.origin = window.location.origin;
          }

          ytPlayer = new YTGlobal.Player(mount, {
            width: "100%",
            height: "100%",
            videoId: initialVideoId,
            playerVars: vars,
            events: {
              onReady: (e: { target: YTPlayerInstance }) => {
                clearTimeout(timeout);
                ytPlayer = e.target;
                directIframeFallback = false;
                patchIframeAttributes(e.target.getIframe?.());
                // Only force mute on init if user muted; avoid unnecessary
                // unMute() before playback starts (triggers stall in Chrome).
                if (desiredMuted || desiredVolume <= 0) {
                  try {
                    e.target.mute();
                  } catch {
                    // Ignore.
                  }
                }
                resolve(e.target);
              },
              onStateChange: (e: { data: number }) => {
                if (!engineActive) return;
                // -1=unstarted, 0=ended, 1=playing, 2=paused, 3=buffering, 5=cued
                if (e.data === 1) {
                  if (ytPlayer) applyAudioPrefs(ytPlayer);
                  const d = ytPlayer?.getDuration() || 0;
                  const t = ytPlayer?.getCurrentTime() || 0;
                  if (Number.isFinite(d) && d > 0) {
                    callbacks?.onProgress(t, Math.floor(d));
                  }
                  reportState("playing");
                } else if (e.data === 2 || e.data === 5) {
                  reportState("paused");
                } else if (e.data === 3) {
                  reportState("buffering");
                } else if (e.data === 0) {
                  clearTimers();
                  reportState("ended");
                }
              },
              onError: (e: { data: number }) => {
                if (!engineActive) return;
                clearTimers();
                callbacks?.onError(Number(e?.data) || 0);
              },
            },
          });

          const createdIframe = slot.querySelector("iframe");
          patchIframeAttributes(createdIframe);
        }),
    )
    .catch((err) => {
      readyPromise = null;
      ytPlayer = null;
      throw err;
    });

  return readyPromise.then((player) => ({ player, created: didCreate }));
}

export async function startYtEngine(
  videoId: string,
  opts: { volume: number; muted: boolean; rate: number },
): Promise<boolean> {
  if (!YT_ID_RE.test(videoId)) return false;
  desiredVolume = opts.volume;
  desiredMuted = opts.muted;
  desiredRate = opts.rate;
  engineActive = true;
  currentVideoId = videoId;
  hasStartedPlaying = false;
  lastObservedTime = -1;
  lastReportedState = "";
  callbacks?.onVisibility?.(true);

  if (directIframeFallback) {
    return mountDirectIframeFallback(videoId, true);
  }

  armStartupWatchdog(videoId);
  startTick();

  try {
    const { player, created } = await ensurePlayer(videoId);
    if (!engineActive || currentVideoId !== videoId) return false;
    patchIframeAttributes(player.getIframe?.());

    if (!created) {
      player.loadVideoById(videoId, 0);
    }
    try {
      player.setPlaybackRate(desiredRate);
    } catch {
      // Ignore.
    }
    player.playVideo();
    return true;
  } catch {
    if (!engineActive || currentVideoId !== videoId) return false;
    return mountDirectIframeFallback(videoId, true);
  }
}

export async function reloadYtEngine(
  videoId: string,
  opts: { volume: number; muted: boolean; rate: number },
): Promise<boolean> {
  if (!YT_ID_RE.test(videoId)) return false;
  destroyPlayerInstance();
  engineActive = true;
  currentVideoId = videoId;
  desiredVolume = opts.volume;
  desiredMuted = opts.muted;
  desiredRate = opts.rate;
  hasStartedPlaying = false;
  lastObservedTime = -1;
  lastReportedState = "";
  callbacks?.onVisibility?.(true);

  // Alternate cleanly to youtube-nocookie direct embed on manual reload if user
  // hits a stubborn buffering stall.
  return mountDirectIframeFallback(videoId, true);
}

export function stopYtEngine() {
  if (!engineActive && !ytPlayer && !directIframeFallback) return;
  engineActive = false;
  currentVideoId = "";
  hasStartedPlaying = false;
  lastObservedTime = -1;
  lastReportedState = "";
  clearTimers();
  callbacks?.onVisibility?.(false);
  if (directIframeFallback) {
    directIframeFallback = false;
    const slot = document.getElementById("ytx-yt-player-slot");
    if (slot) slot.innerHTML = "";
    return;
  }
  try {
    // Use pauseVideo() instead of stopVideo() so subsequent loadVideoById()
    // calls do not hang in a cued/spinner state in Chrome.
    ytPlayer?.pauseVideo();
  } catch {
    // Ignore.
  }
}

export function ytEnginePlay() {
  if (!engineActive || !ytPlayer || directIframeFallback) return;
  try {
    ytPlayer.playVideo();
  } catch {
    // Ignore.
  }
}

export function ytEnginePause() {
  if (!engineActive || !ytPlayer || directIframeFallback) return;
  try {
    ytPlayer.pauseVideo();
  } catch {
    // Ignore.
  }
}

export function ytEngineSeekTo(seconds: number) {
  if (!engineActive || !ytPlayer || directIframeFallback) return;
  try {
    ytPlayer.seekTo(Math.max(0, seconds), true);
  } catch {
    // Ignore.
  }
}

export function ytEngineSetVolume(volume: number, muted: boolean) {
  desiredVolume = volume;
  desiredMuted = muted;
  if (!ytPlayer || directIframeFallback) return;
  try {
    if (muted || volume <= 0) {
      ytPlayer.mute();
    } else {
      ytPlayer.unMute();
      ytPlayer.setVolume(Math.round(Math.max(0, Math.min(1, volume)) * 100));
    }
  } catch {
    // Ignore.
  }
}

export function ytEngineSetRate(rate: number) {
  desiredRate = rate;
  if (!ytPlayer || directIframeFallback) return;
  try {
    ytPlayer.setPlaybackRate(rate);
  } catch {
    // Ignore.
  }
}
