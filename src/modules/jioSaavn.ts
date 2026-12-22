import { playerStore, setPlayerStore, store, updateParam } from "@stores";
import { config } from "@config";
import { stripTopic } from "@utils";

export interface ResolvedSaavn {
  url: string;
  bitrate: string;
  title: string;
  artist: string;
  duration: number;
  image?: string;
}

export async function resolveSaavnStream(
  track: Pick<TrackItem, "title" | "author" | "duration">,
  signal?: AbortSignal,
): Promise<ResolvedSaavn | null> {
  if (!track.title) return null;

  try {
    const qs = new URLSearchParams({
      title: track.title,
      artist: stripTopic(track.author || ""),
      duration: track.duration || "",
      quality: config.quality || "medium",
    });

    const timeout = AbortSignal.timeout(4500);
    const combined = signal
      ? AbortSignal.any([signal, timeout])
      : timeout;

    const res = await fetch(`${store.api}/saavn?${qs.toString()}`, {
      signal: combined,
      headers: { Accept: "application/json" },
    });
    if (!res.ok) return null;

    const data = (await res.json()) as ResolvedSaavn;
    if (!data?.url || !data.url.startsWith("https://aac.saavncdn.com/")) {
      return null;
    }
    return data;
  } catch {
    return null;
  }
}

export default async function (signal?: AbortSignal): Promise<boolean> {
  const { stream, audio } = playerStore;
  const resolved = await resolveSaavnStream(stream, signal);
  if (!resolved) return false;

  setPlayerStore("data", { ...stream, downloadUrl: resolved.url });
  if (resolved.duration > 0) {
    setPlayerStore("fullDuration", resolved.duration);
  }
  setPlayerStore("status", "");
  delete audio.dataset.retried;
  audio.dataset.source = "saavn";
  audio.src = resolved.url;
  audio.play().catch(() => {});

  if (playerStore.saveProgress && stream.id) {
    updateParam("s", stream.id);
  }
  return true;
}
