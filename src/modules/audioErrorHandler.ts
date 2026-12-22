import { setStore, playerStore, setPlayerStore } from "@stores";
import { streamCache } from "./audioCache";
import { playYtAudio } from "./ytAudioEngine";
import trySaavn from "./jioSaavn";

export default function (
  audio: HTMLAudioElement | HTMLVideoElement,
  prefetch = "",
) {
  audio.pause();
  const { proxy } = playerStore;

  if (!audio.src || audio.src === location.href) return;

  const id = prefetch || playerStore.stream.id;
  const source = audio.dataset.source || "";

  // Do not trigger fallback cascades for background prefetch elements.
  if (prefetch) {
    streamCache.remove(id);
    return;
  }

  // If an Invidious direct stream failed (e.g. 403 IP mismatch), try proxying once first.
  if (source === "invidious" && proxy && audio.dataset.retried !== "true") {
    try {
      const url = new URL(audio.src);
      if (url.origin !== proxy) {
        const newSrc = audio.src.replace(url.origin, proxy);
        if (newSrc !== audio.src) {
          audio.dataset.retried = "true";
          audio.src = newSrc;
          audio.play().catch(() => {});
          return;
        }
      }
    } catch {
      // Fall through to next audio fallback.
    }
  }

  streamCache.remove(id);

  // If not watching video, automatically fail over to Saavn MP4 then hidden audio-only engine.
  if (!playerStore.isWatching && id) {
    if (source !== "saavn" && source !== "yt-fallback") {
      setPlayerStore("status", "Switching audio source...");
      trySaavn().then((ok) => {
        if (!ok && playerStore.stream.id === id) {
          playYtAudio(id).then((started) => {
            if (!started) {
              setPlayerStore({
                playbackState: "none",
                status: "Streaming Failed",
              });
              setStore("snackbar", "Streaming Failed");
            }
          });
        }
      });
      return;
    }

    playYtAudio(id).then((started) => {
      if (!started) {
        setPlayerStore({
          playbackState: "none",
          status: "Streaming Failed",
        });
        setStore("snackbar", "Streaming Failed");
      }
    });
    return;
  }

  setPlayerStore({
    playbackState: "none",
    status: "Streaming Failed",
  });
  setStore("snackbar", "Streaming Failed");
}
