import { getIndiaFeed } from "../src/backend/indiaCatalog.js";
import { withVercelHandler } from "./_utils.js";

export default withVercelHandler(async (request, corsHeaders) => {
  const url = new URL(request.url);
  const category = (url.searchParams.get("category") || "trending").trim();
  const refresh = url.searchParams.get("refresh") === "1";

  const data = await getIndiaFeed(category, refresh);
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
