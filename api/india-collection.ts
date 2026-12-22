import { getIndiaCollection } from "../src/backend/indiaCatalog.js";
import { withVercelHandler } from "./_utils.js";

export default withVercelHandler(async (request, corsHeaders) => {
  const url = new URL(request.url);
  const id = (url.searchParams.get("id") || "").trim();
  const type = url.searchParams.get("type") === "album" ? "album" : "playlist";

  if (!id || !/^[a-zA-Z0-9_-]{4,24}$/.test(id)) {
    return new Response(JSON.stringify({ error: "Invalid collection id" }), {
      status: 400,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }

  const data = await getIndiaCollection(type, id);
  return new Response(JSON.stringify(data), {
    status: 200,
    headers: {
      ...corsHeaders,
      "Content-Type": "application/json",
      "Cache-Control": "public, max-age=600, s-maxage=3600, stale-while-revalidate=3600",
    },
  });
});
