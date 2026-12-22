import { playerStore, setPlayerStore } from "@stores";
import { shuffle } from "@utils";
import { streamCache } from "./audioCache";

// Keep verified CORS-enabled instance first for faster resolution.
const instances = [
  "https://invidious.darkness.services",
  ...shuffle([
    "https://yt.chocolatemoo53.com",
    "https://invidious.f5.si",
    "https://invi.susurrando.com",
    "https://eu.yt.chocolatemoo53.com",
  ]),
];

function withTimeout(signal: AbortSignal | undefined, ms: number): AbortSignal {
  const timeout = AbortSignal.timeout(ms);
  return signal ? AbortSignal.any([signal, timeout]) : timeout;
}

export default async function (
  id: string,
  signal?: AbortSignal,
): Promise<Invidious | Record<"error" | "message", string>> {
  const fetchData = async (proxy: string): Promise<Invidious> => {
    const url = proxy
      ? `${proxy}/api/v1/videos/${id}`
      : `/${id[0]}/${id.slice(1)}`;
    const res = await fetch(url, {
      headers: { Accept: "application/json" },
      signal: withTimeout(signal, 4000),
    });
    if (!res.ok) throw new Error(`HTTP error! status: ${res.status}`);
    const data = await res.json();

    if (
      !data ||
      !("adaptiveFormats" in data) ||
      !Array.isArray(data.adaptiveFormats)
    ) {
      throw new Error(
        data?.error ||
          "Invalid response: adaptiveFormats missing or not an array",
      );
    }

    if (
      !data.adaptiveFormats.every(
        (f: { type: string }) => typeof f.type === "string",
      )
    ) {
      throw new Error("Invalid response: formats missing type property");
    }

    if (
      !data.adaptiveFormats.some((f: { type: string }) =>
        f.type.startsWith("audio"),
      )
    ) {
      throw new Error("Invalid response: no audio streams found");
    }

    return data;
  };

  async function getData() {
    if (playerStore.proxy) {
      const p = playerStore.proxy;
      try {
        const data = await fetchData(p);
        data.proxy = p;
        return data;
      } catch (e) {
        if (signal?.aborted) return undefined;
        console.warn(
          `Prefetch failed with error ${(e as Error).message} on ${p}, starting retries...`,
        );
      }
    }

    for (const proxy of instances) {
      if (proxy === playerStore.proxy) continue;
      if (signal?.aborted) return undefined;
      try {
        const data = await fetchData(proxy);
        data.proxy = proxy;
        return data;
      } catch {
        console.warn(`Proxy ${proxy} failed, trying next...`);
      }
    }

    return undefined;
  }

  const cached = streamCache.get(id) as Invidious;
  const data = cached || (await getData());

  if (data) {
    streamCache.set(id, data);
    setPlayerStore("proxy", data.proxy || "");
    return data;
  }

  return {
    error: "All proxies failed",
    message: "Failed to fetch stream data from available instances",
  };
}
