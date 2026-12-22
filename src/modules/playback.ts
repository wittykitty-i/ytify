import {
  playerStore,
  setPlayerStore,
  setStore,
  store,
  t,
  updateParam,
} from "@stores";
import { config } from "@config";
import {
  convertSStoHHMMSS,
  generateImageUrl,
  isTopicAuthor,
  parseDuration,
  stripTopic,
} from "@utils";
import { getTracksMap, saveTracksMap } from "@modules/library";
import {
  getCachedOpusUrl,
  getCachedThumbnailUrl,
  streamCache,
} from "@modules/audioCache";
import { fetchSponsorSegments } from "@modules/sponsorBlock";
import { playYtAudio, stopYtAudio } from "@modules/ytAudioEngine";
import { resolveSaavnStream } from "@modules/jioSaavn";

export function proxyHandler(url: string, prefetch?: boolean) {
  const isVideo = Boolean(document.querySelector("video"));
  const useProxy = isTopicAuthor(playerStore.stream.author) && !isVideo;

  if (!prefetch) setPlayerStore("status", t("player_audiostreams_insert"));

  const link = new URL(url);
  const origin = link.origin;
  const proxy = playerStore.proxy;

  return useProxy && proxy && !url.includes("&fallback")
    ? url.replace(origin, proxy)
    : url;
}

export async function quickSwitch() {
  const { audio, stream, playbackState } = playerStore;
  if (!stream.id) return;
  if (playbackState === "playing") audio.pause();
  const timeOfSwitch = audio.currentTime;
  await player(stream.id);
  setPlayerStore("currentTime", timeOfSwitch);
  audio.play();
}

async function preferredStream(audioStreams: AudioStream[]) {
  const preferedCodec = (await playerStore.supportsOpus) ? "opus" : "aac";

  const itags = {
    worst: {
      opus: [600, 249, 251],
      aac: [599, 139, 140],
    },
    low: {
      opus: [249, 600, 251],
      aac: [139, 599, 140],
    },
    medium: {
      opus: [250, 249, 251],
      aac: [139, 140],
    },
    high: {
      opus: [251],
      aac: [140],
    },
  }[config.quality || "medium"][preferedCodec];
  let stream!: AudioStream;
  for (const itag of itags) {
    if (stream?.url) continue;
    const v = audioStreams.find((v) => v.url.includes(`itag=${itag}`));
    if (v) stream = v;
  }

  return stream || audioStreams[audioStreams.length - 1];
}

function handleXtags(audioStreams: AudioStream[]) {
  const isDRC = (url: string) => url.includes("drc%3D1");
  const useDRC =
    config.stableVolume && Boolean(audioStreams.find((a) => isDRC(a.url)));
  const isOriginal = (a: { url: string }) => !a.url.includes("acont%3Ddubbed");

  const filtered = audioStreams
    .filter((a) => (useDRC ? isDRC(a.url) : !isDRC(a.url)))
    .filter(isOriginal);
  return filtered.length > 0 ? filtered : audioStreams;
}

export async function applyMetadata(data: TrackItem) {
  setPlayerStore("stream", data);

  let music = false;
  const authorText = stripTopic(playerStore.stream.author);
  if (isTopicAuthor(data.author)) {
    music = true;
  }

  setPlayerStore("isMusic", music);

  if (music && playerStore.saveProgress) {
    setPlayerStore("saveProgress", false);
    updateParam("t");
    updateParam("s");
  }

  if (config.sponsorblock && data.id) {
    fetchSponsorSegments(data.id, data.author);
  }

  const metadataObj: MediaMetadataInit = {
    title: data.title,
    artist: authorText,
    album: playerStore.context.src,
  };

  let img = generateImageUrl(data.id, "maxres", music);
  try {
    const cachedThumb = await getCachedThumbnailUrl(data.id, music);
    if (cachedThumb) img = cachedThumb;
  } catch {}

  if (config.loadImage) {
    setPlayerStore("mediaArtwork", img);
    metadataObj.artwork = [
      { src: img, sizes: "96x96" },
      { src: img, sizes: "128x128" },
      { src: img, sizes: "192x192" },
      { src: img, sizes: "256x256" },
      { src: img, sizes: "384x384" },
      { src: img, sizes: "512x512" },
    ];
  }

  document.title = data.title + " - ytify";

  if ("mediaSession" in navigator) {
    const { updateMediaSessionPosition } =
      await import("@modules/mediaSession");
    updateMediaSessionPosition();
    navigator.mediaSession.metadata = new MediaMetadata(metadataObj);
  }

  // Dynamic fix for tracks with corrupted "Release - Topic" author
  const rawAuthor = data.author?.trim().toLowerCase();
  if (rawAuthor === "release - topic" || rawAuthor === "release") {
    import("@modules/metadataFixer").then(async (m) => {
      const fixed = await m.fixSingleTrack(data);
      if (fixed.author !== data.author && playerStore.stream.id === data.id) {
        applyMetadata(fixed);
        const tracks = getTracksMap();
        if (tracks[data.id]) {
          tracks[data.id].author = fixed.author;
          tracks[data.id].authorId = fixed.authorId;
          tracks[data.id].modified = Date.now();
          saveTracksMap(tracks);
          setStore("libraryUpdated", (c) => (c || 0) + 1);
        }
      }
    });
  }
}

async function applyAudioStreams(
  audioStreams: AudioStream[],
  prefetchNode?: HTMLAudioElement,
) {
  if (!prefetchNode) setPlayerStore("status", t("player_audiostreams_setup"));

  const noOfBitrates = audioStreams.length;

  if (!noOfBitrates) {
    setPlayerStore("status", t("player_audiostreams_null"));
    setPlayerStore("playbackState", "none");
    return false;
  }

  const stream = await preferredStream(handleXtags(audioStreams));
  if (!stream?.url) return false;

  const target = prefetchNode || playerStore.audio;
  delete target.dataset.retried;
  target.dataset.source = "invidious";
  target.src = proxyHandler(stream.url, Boolean(prefetchNode));
  if (!prefetchNode) {
    target.play().catch(() => {});
  }
  return true;
}

async function tryServerAudioInfo(
  id: string,
  signal: AbortSignal,
): Promise<{
  streamUrl: string;
  title: string;
  author: string;
  authorId: string;
  duration: number;
} | null> {
  try {
    const res = await fetch(
      `${store.api}/audio?id=${encodeURIComponent(id)}&info=1`,
      {
        signal: AbortSignal.any([signal, AbortSignal.timeout(4500)]),
        headers: { Accept: "application/json" },
      },
    );
    if (!res.ok) return null;
    const data = await res.json();
    if (!data?.ok || !data.streamUrl) return null;
    return {
      streamUrl: `${store.api}${data.streamUrl}`,
      title: data.title || "",
      author: data.author || "",
      authorId: data.authorId || "",
      duration: data.duration || 0,
    };
  } catch {
    return null;
  }
}

let playerAbortController: AbortController;
export async function player(id?: string) {
  if (playerAbortController) playerAbortController.abort();
  playerAbortController = new AbortController();
  const signal = playerAbortController.signal;

  if (!id) return;

  // Always stop any previous hidden audio-only engine session before switching.
  stopYtAudio();

  const enforceVideo = !playerStore.isMusic && playerStore.isWatching;
  const knownTrack =
    playerStore.stream.id === id ? playerStore.stream : getTracksMap()[id];

  // Immediately show artwork and metadata for instant perceived response.
  if (knownTrack?.title) {
    applyMetadata({
      id,
      title: knownTrack.title,
      author: knownTrack.author || "",
      duration: knownTrack.duration || "00:00",
      authorId: knownTrack.authorId || "",
    });
    const knownDur = parseDuration(knownTrack.duration || "");
    if (knownDur > 0) setPlayerStore("fullDuration", knownDur);
  }

  if (!enforceVideo) {
    // 1. Offline OPFS cache (0ms playback).
    try {
      const cachedUrl = await getCachedOpusUrl(id);
      if (cachedUrl) {
        if (config.sponsorblock && !knownTrack?.title) {
          fetchSponsorSegments(id, playerStore.stream.author);
        }

        delete playerStore.audio.dataset.retried;
        playerStore.audio.dataset.source = "cache";
        playerStore.audio.src = cachedUrl;
        setPlayerStore({
          playbackState: "playing",
          status: "",
        });
        playerStore.audio.play().catch(() => {});
        return;
      }
    } catch (e) {
      console.warn(
        "[OPFS] Failed to play from cache, falling back to network",
        e,
      );
    }

    setPlayerStore({
      playbackState: "loading",
      status: "Extracting audio...",
      currentTime: 0,
    });

    // 2. Race direct server-side YouTube audio-only proxy + JioSaavn audio-only MP4.
    const saavnPromise = knownTrack?.title
      ? resolveSaavnStream(knownTrack, signal)
      : Promise.resolve(null);
    const serverAudioPromise = tryServerAudioInfo(id, signal);

    // Check server-side direct YouTube audio first if it resolves fast (exact track).
    const serverAudio = await serverAudioPromise;
    if (signal.aborted) return;

    if (serverAudio) {
      if (serverAudio.title && !knownTrack?.title) {
        await applyMetadata({
          id,
          title: serverAudio.title,
          author: serverAudio.author,
          duration: convertSStoHHMMSS(serverAudio.duration),
          authorId: serverAudio.authorId,
        });
      }
      if (serverAudio.duration > 0) {
        setPlayerStore("fullDuration", serverAudio.duration);
      }
      delete playerStore.audio.dataset.retried;
      playerStore.audio.dataset.source = "server-audio";
      playerStore.audio.src = serverAudio.streamUrl;
      setPlayerStore("status", "");
      playerStore.audio.play().catch(() => {});
      return;
    }

    // 3. Direct JioSaavn audio-only MP4 (verified 206 audio/mp4, CORS *, instant seek).
    const saavn = await saavnPromise;
    if (signal.aborted) return;

    if (saavn && store.useSaavn) {
      setPlayerStore("data", { ...playerStore.stream, downloadUrl: saavn.url });
      if (saavn.duration > 0) {
        setPlayerStore("fullDuration", saavn.duration);
      }
      delete playerStore.audio.dataset.retried;
      playerStore.audio.dataset.source = "saavn";
      playerStore.audio.src = saavn.url;
      setPlayerStore("status", "");
      playerStore.audio.play().catch(() => {});
      return;
    }
  }

  // 4. Cached / live Invidious audio-only adaptiveFormats.
  const cachedInvidious = streamCache.get(id) as Invidious | undefined;
  const getStreamData = await import("@modules/getStreamData").then(
    (mod) => mod.default,
  );
  const data = cachedInvidious || (await getStreamData(id, signal));
  if (signal.aborted) return;

  if (data && "adaptiveFormats" in data) {
    const invidiousData = data as Invidious;
    setPlayerStore({
      data: invidiousData,
      fullDuration: invidiousData.lengthSeconds,
    });

    await applyMetadata({
      id,
      title: invidiousData.title,
      author: invidiousData.author,
      duration: convertSStoHHMMSS(invidiousData.lengthSeconds),
      authorId: invidiousData.authorId,
    });

    const applied = await applyAudioStreams(
      invidiousData.adaptiveFormats
        .filter((f) => f.type.startsWith("audio"))
        .sort((a, b) => parseInt(a.bitrate) - parseInt(b.bitrate)),
    );

    if (config.similarContent && !enforceVideo)
      import("@modules/enqueueRelatedStreams").then((mod) =>
        mod.default(invidiousData.recommendedVideos),
      );

    if (config.discover)
      import("@modules/setDiscoveries").then((mod) => {
        setTimeout(() => {
          mod.default(id, invidiousData.recommendedVideos);
        }, 1e5);
      });

    if (applied) return;
  }

  // 5. Guaranteed zero-video hidden audio-only engine fallback for restricted tracks.
  if (!enforceVideo) {
    const started = await playYtAudio(id);
    if (started) return;
  }

  setPlayerStore({
    playbackState: "none",
    status: "Loading Audio Failed",
  });
  setStore("snackbar", playerStore.status);
}
