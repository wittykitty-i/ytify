import { playerStore, playNext, playPrev, queueStore } from "@stores";
import {
  isYtAudioActive,
  ytAudioGetCurrentTime,
  ytAudioGetDuration,
  ytAudioPause,
  ytAudioPlay,
  ytAudioSeekBy,
  ytAudioSeekTo,
} from "@modules/ytAudioEngine";

export function initMediaSession() {
  if (!("mediaSession" in navigator)) return;

  const msn = navigator.mediaSession;

  msn.setActionHandler("play", () => {
    if (isYtAudioActive()) ytAudioPlay();
    else playerStore.audio.play();
  });

  msn.setActionHandler("pause", () => {
    if (isYtAudioActive()) ytAudioPause();
    else playerStore.audio.pause();
  });

  msn.setActionHandler("seekbackward", (details) => {
    const skipTime = details.seekOffset || 15;
    if (isYtAudioActive()) {
      ytAudioSeekBy(-skipTime);
      return;
    }
    playerStore.audio.currentTime = Math.max(
      playerStore.audio.currentTime - skipTime,
      0,
    );
  });

  msn.setActionHandler("seekforward", (details) => {
    const skipTime = details.seekOffset || 15;
    if (isYtAudioActive()) {
      ytAudioSeekBy(skipTime);
      return;
    }
    playerStore.audio.currentTime = Math.min(
      playerStore.audio.currentTime + skipTime,
      playerStore.audio.duration,
    );
  });

  msn.setActionHandler("previoustrack", () => {
    if (queueStore.history.length) {
      playPrev();
    }
  });

  msn.setActionHandler("nexttrack", () => {
    if (queueStore.list.length) {
      playNext();
    }
  });

  msn.setActionHandler("stop", () => {
    if (isYtAudioActive()) {
      ytAudioPause();
      ytAudioSeekTo(0);
      return;
    }
    playerStore.audio.pause();
    playerStore.audio.currentTime = 0;
  });

  msn.setActionHandler("seekto", (details) => {
    if (details.seekTime !== undefined) {
      if (isYtAudioActive()) ytAudioSeekTo(details.seekTime);
      else playerStore.audio.currentTime = details.seekTime;
    }
  });
}

export function updateMediaSessionPosition() {
  if (
    !("mediaSession" in navigator) ||
    !("setPositionState" in navigator.mediaSession)
  )
    return;

  const { audio } = playerStore;
  const duration = isYtAudioActive() ? ytAudioGetDuration() : audio.duration;
  const position = isYtAudioActive() ? ytAudioGetCurrentTime() : audio.currentTime;
  if (!isNaN(duration) && duration > 0) {
    try {
      navigator.mediaSession.setPositionState({
        duration,
        playbackRate: audio.playbackRate || playerStore.playbackRate || 1,
        position: Math.min(position, duration),
      });
    } catch (e) {
      console.error("Error updating media session position state:", e);
    }
  }
}

export function updateMediaSessionPlaybackState(
  state: "playing" | "paused" | "none",
) {
  if (!("mediaSession" in navigator)) return;
  navigator.mediaSession.playbackState =
    state === "none" ? "none" : state === "playing" ? "playing" : "paused";
}
