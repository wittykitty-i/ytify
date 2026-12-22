import {
  playerStore,
  playNext,
  queueStore,
  setPlayerStore,
  updateParam,
} from "@stores";
import { config } from "@config";
import {
  addToCollection,
  cacheTrackOnFinished,
  recordTrackPlay,
} from "@modules/library";
import {
  checkSponsorBlock,
  clearSponsorSegments,
} from "@modules/sponsorBlock";

interface YTPlayerInstance {
  loadVideoById(id: string, startSeconds?: number): void;
  playVideo(): void;
  pauseVideo(): void;
  stopVideo(): void;
  seekTo(seconds: number, allowSeekAhead?: boolean): void;
  setVolume(volume: number): void;
  setPlaybackRate(rate: number): void;
  getCurrentTime(): number;
  getDuration(): number;
  getPlayerState(): number;
  getVideoData?: () => { title?: string; author?: string; video_id?: string };
}

declare global {
  interface Window {
    YT?: {
      Player: new (
        el: HTMLElement | string,
        opts: Record<string, unknown>,
      ) => YTPlayerInstance;
      PlayerState?: {
        ENDED: number;
        PLAYING: number;
        PAUSED: number;
        BUFFERING: number;
      };
    };
    onYouTubeIframeAPIReady?: () => void;
  }
}

let ytPlayer: YTPlayerInstance | null = null;
let readyPromise: Promise<YTPlayerInstance> | null = null;
let active = false;
let currentVideoId = "";
let tickTimer: number | null = null;
let historyTimer: number | null = null;
let playCountedForId = "";

const VIDEO_ID_RE = /^[a-zA-Z0-9_-]{11}$/;

export function isYtAudioActive(): boolean {
  return active;
}

function clearTimers() {
  if (tickTimer !== null) {
    clearInterval(tickTimer);
    tickTimer = null;
  }
  if (historyTimer !== null) {
    clearTimeout(historyTimer);
    historyTimer = null;
  }
}

function startTicking() {
  if (tickTimer !== null) clearInterval(tickTimer);
  tickTimer = window.setInterval(() => {
    if (!active || !ytPlayer) return;
    try {
      const t = ytPlayer.getCurrentTime() || 0;
      const d = Math.floor(ytPlayer.getDuration() || 0);
      if (d > 0 && playerStore.fullDuration !== d) {
        setPlayerStore("fullDuration", d);
      }
      const isSeeking = document.activeElement?.matches('input[type="range"]');
      if (!isSeeking) {
        setPlayerStore("currentTime", Math.floor(t));
      }
      if (playerStore.lrcSync) playerStore.lrcSync(t);
      checkSponsorBlock(t);
    } catch {
      // Ignore transient iframe state errors.
    }
  }, 300);
}

function updateMediaSession(state: "playing" | "paused" | "none") {
  if (!("mediaSession" in navigator)) return;
  import("@modules/mediaSession").then((m) => {
    m.updateMediaSessionPlaybackState(state);
    if (state === "playing" || state === "paused") {
      try {
        const dur = ytAudioGetDuration();
        const pos = ytAudioGetCurrentTime();
        if (dur > 0 && "setPositionState" in navigator.mediaSession) {
          navigator.mediaSession.setPositionState({
            duration: dur,
            playbackRate: playerStore.playbackRate || 1,
            position: Math.min(pos, dur),
          });
        }
      } catch {
        // Ignore invalid position state.
      }
    }
  });
}

function ensureHostElement(): HTMLElement {
  let host = document.getElementById("yt-audio-only-host");
  if (!host) {
    host = document.createElement("div");
    host.id = "yt-audio-only-host";
    host.setAttribute("aria-hidden", "true");
    host.style.position = "fixed";
    host.style.left = "-9999px";
    host.style.bottom = "0";
    host.style.width = "1px";
    host.style.height = "1px";
    host.style.opacity = "0";
    host.style.pointerEvents = "none";
    host.style.overflow = "hidden";
    host.style.zIndex = "-1";
    const mount = document.createElement("div");
    mount.id = "yt-audio-only-mount";
    host.appendChild(mount);
    document.body.appendChild(host);
  }
  return document.getElementById("yt-audio-only-mount") || host;
}

function loadIframeApi(): Promise<void> {
  if (window.YT?.Player) return Promise.resolve();
  return new Promise((resolve, reject) => {
    const existing = document.querySelector(
      'script[src="https://www.youtube.com/iframe_api"]',
    );
    const prev = window.onYouTubeIframeAPIReady;
    const timeout = window.setTimeout(() => {
      reject(new Error("YouTube audio engine timed out"));
    }, 10000);

    window.onYouTubeIframeAPIReady = () => {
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
        reject(new Error("Failed to load YouTube audio engine"));
      };
      document.head.appendChild(script);
    }
  });
}

function handleStateChange(state: number) {
  if (!active) return;
  // 0=ENDED, 1=PLAYING, 2=PAUSED, 3=BUFFERING
  if (state === 1) {
    setPlayerStore({
      playbackState: "playing",
      status: "",
    });
    const d = Math.floor(ytPlayer?.getDuration() || 0);
    if (d > 0) setPlayerStore("fullDuration", d);
    startTicking();
    updateMediaSession("playing");

    const id = currentVideoId;
    if (id && playCountedForId !== id) {
      if (historyTimer !== null) clearTimeout(historyTimer);
      historyTimer = window.setTimeout(() => {
        if (active && currentVideoId === id && playCountedForId !== id) {
          playCountedForId = id;
          recordTrackPlay(playerStore.stream);
          if (config.history) {
            addToCollection("history", [playerStore.stream]);
          }
        }
      }, 10_000);
    }
  } else if (state === 2) {
    setPlayerStore("playbackState", "paused");
    if (historyTimer !== null) {
      clearTimeout(historyTimer);
      historyTimer = null;
    }
    updateMediaSession("paused");
  } else if (state === 3) {
    setPlayerStore("playbackState", "loading");
  } else if (state === 0) {
    if (playerStore.loop) {
      ytPlayer?.seekTo(0, true);
      ytPlayer?.playVideo();
      return;
    }
    cacheTrackOnFinished(playerStore.stream);
    if (queueStore.list.length) {
      playNext();
    } else {
      updateParam("s");
      updateParam("t");
      setPlayerStore("saveProgress", false);
      setPlayerStore("playbackState", "none");
      clearSponsorSegments();
      clearTimers();
      updateMediaSession("none");
    }
  }
}

function getOrCreatePlayer(initialVideoId: string): Promise<YTPlayerInstance> {
  if (readyPromise) return readyPromise;

  readyPromise = loadIframeApi()
    .then(
      () =>
        new Promise<YTPlayerInstance>((resolve, reject) => {
          const el = ensureHostElement();
          const timeout = window.setTimeout(() => {
            reject(new Error("Audio engine init timeout"));
          }, 10000);

          ytPlayer = new window.YT!.Player(el, {
            height: "1",
            width: "1",
            videoId: initialVideoId,
            playerVars: {
              autoplay: 1,
              controls: 0,
              disablekb: 1,
              fs: 0,
              iv_load_policy: 3,
              modestbranding: 1,
              playsinline: 1,
              rel: 0,
              origin: location.origin,
            },
            events: {
              onReady: (e: { target: YTPlayerInstance }) => {
                clearTimeout(timeout);
                ytPlayer = e.target;
                e.target.setVolume(Math.round(playerStore.volume * 100));
                if (playerStore.playbackRate !== 1) {
                  e.target.setPlaybackRate(playerStore.playbackRate);
                }
                resolve(e.target);
              },
              onStateChange: (e: { data: number }) => {
                handleStateChange(e.data);
              },
              onError: () => {
                if (!active) return;
                setPlayerStore({
                  playbackState: "none",
                  status: "Track unavailable for playback",
                });
              },
            },
          });
        }),
    )
    .catch((err) => {
      readyPromise = null;
      throw err;
    });

  return readyPromise;
}

export async function playYtAudio(id: string): Promise<boolean> {
  if (!VIDEO_ID_RE.test(id)) return false;

  // Silence HTMLAudioElement so two streams never overlap.
  try {
    playerStore.audio.pause();
    playerStore.audio.removeAttribute("src");
    playerStore.audio.load();
  } catch {
    // Ignore.
  }

  active = true;
  currentVideoId = id;
  playCountedForId = "";
  setPlayerStore({
    playbackState: "loading",
    status: "Loading audio...",
    currentTime: 0,
  });

  try {
    const p = await getOrCreatePlayer(id);
    if (!active || currentVideoId !== id) return false;
    p.setVolume(Math.round(playerStore.volume * 100));
    p.setPlaybackRate(playerStore.playbackRate);
    const loadedId = p.getVideoData?.()?.video_id;
    if (loadedId !== id) {
      p.loadVideoById(id, 0);
    }
    p.playVideo();
    return true;
  } catch {
    active = false;
    return false;
  }
}

export function stopYtAudio() {
  if (!active && !ytPlayer) return;
  active = false;
  currentVideoId = "";
  clearTimers();
  try {
    ytPlayer?.stopVideo();
  } catch {
    // Ignore.
  }
}

export function ytAudioPlay() {
  if (!active || !ytPlayer) return;
  ytPlayer.playVideo();
}

export function ytAudioPause() {
  if (!active || !ytPlayer) return;
  ytPlayer.pauseVideo();
}

export function ytAudioSeekTo(seconds: number) {
  if (!active || !ytPlayer) return;
  const clamped = Math.max(0, seconds);
  ytPlayer.seekTo(clamped, true);
  setPlayerStore("currentTime", Math.floor(clamped));
}

export function ytAudioSeekBy(delta: number) {
  if (!active || !ytPlayer) return;
  ytAudioSeekTo(ytAudioGetCurrentTime() + delta);
}

export function ytAudioSetVolume(volume: number) {
  if (!ytPlayer) return;
  try {
    ytPlayer.setVolume(Math.round(Math.max(0, Math.min(1, volume)) * 100));
  } catch {
    // Ignore.
  }
}

export function ytAudioSetRate(rate: number) {
  if (!ytPlayer) return;
  try {
    ytPlayer.setPlaybackRate(rate);
  } catch {
    // Ignore.
  }
}

export function ytAudioGetCurrentTime(): number {
  if (!active || !ytPlayer) return 0;
  try {
    return ytPlayer.getCurrentTime() || 0;
  } catch {
    return 0;
  }
}

export function ytAudioGetDuration(): number {
  if (!active || !ytPlayer) return 0;
  try {
    return ytPlayer.getDuration() || 0;
  } catch {
    return 0;
  }
}
