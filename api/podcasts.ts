import { getIndianPodcasts } from "../src/backend/podcastsCatalog.js";
import { withVercelHandler } from "./_utils.js";

export default withVercelHandler(async (request, corsHeaders) => {
  const url = new URL(request.url);
  const topic = (url.searchParams.get("topic") || "trending").trim();
  const q = (url.searchParams.get("q") || "").trim();
  const refresh = url.searchParams.get("refresh") === "1";

  const data = await getIndianPodcasts(topic, q, refresh);
  return new Response(JSON.stringify(data), {
    status: 200,
    headers: {
      ...corsHeaders,
      "Content-Type": "application/json",
      "Cache-Control": refresh
        ? "no-store"
        : "public, max-age=300, s-maxage=900, stale-while-revalidate=1800",
    },
  });
});
