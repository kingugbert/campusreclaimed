import Anthropic from "npm:@anthropic-ai/sdk@0.27.0";
import { createClient } from "npm:@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

const json = (data: unknown, status = 200) =>
  new Response(JSON.stringify(data), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });

// Pick the closest entry in reference_prices for this item (same category), judged by Claude.
// Returns null when nothing is close enough; the caller then falls back to web search.
async function matchReferencePrice(supabase: any, anthropic: any, item: any) {
  let q = supabase.from("reference_prices")
    .select("id, name, brand, category, subcategory, price").limit(2000);
  if (item.category) q = q.ilike("category", item.category);
  const { data: rows, error } = await q;
  if (error || !rows || rows.length === 0) return null;

  const meta = item.metadata || {};
  const words = (t: string) => (t || "").toLowerCase().split(/[^a-z0-9]+/).filter((w) => w.length > 2);
  const itemWords = new Set(words([item.item_description, meta.subcategory, meta.brand, meta.color, meta.material].join(" ")));

  // Large lists: keep the 300 entries sharing the most words with the item
  let cands = rows;
  if (rows.length > 300) {
    cands = rows
      .map((r: any) => ({ r, s: words(`${r.name} ${r.brand || ""} ${r.subcategory || ""}`).filter((w) => itemWords.has(w)).length }))
      .sort((a: any, b: any) => b.s - a.s).slice(0, 300).map((x: any) => x.r);
  }

  const list = cands.map((r: any) => `${r.id} | ${r.name}${r.brand ? ` | ${r.brand}` : ""}${r.subcategory ? ` | ${r.subcategory}` : ""}`).join("\n");
  const facts = [
    `Description: ${item.item_description}`,
    `Category: ${item.category || "unknown"}`,
    meta.subcategory && `Type: ${meta.subcategory}`,
    meta.brand && `Brand: ${meta.brand}`,
    meta.dimensions && `Dimensions: ${meta.dimensions}`,
    meta.color && `Color: ${meta.color}`,
    meta.material && `Material: ${meta.material}`,
  ].filter(Boolean).join("\n");

  try {
    const res = await anthropic.messages.create({
      model: "claude-haiku-4-5",
      max_tokens: 150,
      messages: [{ role: "user", content: `Match a secondhand item to a price list.

ITEM
${facts}

PRICE LIST (id | name | brand | type)
${list}

Choose the single entry that is the same product or a very close equivalent (same kind of item, and for furniture a similar size). Be strict: a different kind of item, a clearly different size, or a different brand when the brand matters is NOT a match.
Return ONLY JSON: {"id": "<id from the list or null>", "confidence": "high" | "medium" | "low"}
high = same product or an equivalent in the same size; medium = same kind of item but size or model is uncertain; low = weak.` }],
    });
    const raw = res.content[0].type === "text" ? res.content[0].text.trim() : "";
    const parsed = JSON.parse(raw.replace(/^```(?:json)?|```$/g, "").trim());
    if (!parsed.id || parsed.id === "null") return null;
    const row = cands.find((r: any) => r.id === parsed.id);
    if (!row || !["high", "medium", "low"].includes(parsed.confidence)) return null;
    return { row, confidence: parsed.confidence as string };
  } catch (e) {
    console.error("reference match failed:", e);
    return null; // fall back to web lookup
  }
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const anthropicKey = Deno.env.get("ANTHROPIC_API_KEY");
    const braveKey = Deno.env.get("BRAVE_SEARCH_API_KEY");

    if (!anthropicKey) return json({ error: "ANTHROPIC_API_KEY not configured" }, 500);

    const supabase = createClient(supabaseUrl, serviceKey);

    // ── Caller must be a signed-in user (function is deployed with --no-verify-jwt) ──
    const token = (req.headers.get("Authorization") ?? "").replace(/^Bearer\s+/i, "");
    const { data: authData } = token ? await supabase.auth.getUser(token) : { data: null };
    if (!authData?.user) return json({ error: "Unauthorized" }, 401);

    const body = await req.json();
    const { itemId, autoApply } = body;
    if (!itemId) return json({ error: "itemId required" }, 400);

    // ── Fetch item details ──
    const { data: item, error: itemErr } = await supabase
      .from("donation_items")
      .select("id, item_description, category, metadata, item_image_url")
      .eq("id", itemId)
      .maybeSingle();

    if (itemErr || !item) return json({ error: "Item not found" }, 404);

    // ── Step 0: imported reference price list (admin-uploaded spreadsheet) ──
    const anthropic = new Anthropic({ apiKey: anthropicKey });
    const ref = await matchReferencePrice(supabase, anthropic, item);
    if (ref && (ref.confidence === "high" || ref.confidence === "medium")) {
      let applied = false;
      if (autoApply && ref.confidence === "high") {
        // Only fill an empty value — never overwrite a price someone already set
        const { data: upd } = await supabase.from("donation_items")
          .update({ compare_at_price: ref.row.price })
          .eq("id", itemId).is("compare_at_price", null).select("id");
        applied = !!upd && upd.length > 0;
      }
      return json({
        source: "reference",
        applied,
        product_name: ref.row.name,
        confidence: ref.confidence,
        results: [{
          title: ref.row.name,
          url: "",
          retailer: `Price list${ref.confidence === "medium" ? " (similar item)" : ""}: ${ref.row.name}`,
          price: Number(ref.row.price),
          snippet: "",
          source: "reference",
        }],
      });
    }
    // Intake auto-apply never spends a web search or applies unreviewed web prices
    if (autoApply) return json({ source: "none", applied: false, results: [] });

    if (!braveKey) return json({ error: "BRAVE_SEARCH_API_KEY not configured — add this secret in Supabase dashboard" }, 500);

    // ── Get primary image ──
    const { data: images } = await supabase
      .from("item_images")
      .select("image_url")
      .eq("item_id", itemId)
      .order("display_order")
      .limit(1);

    const imageUrl = images?.[0]?.image_url || item.item_image_url;
    if (!imageUrl) return json({ error: "No image available for this item — upload a photo first" }, 400);

    // ── Step 1: Claude vision → identify specific product ──
    const identifyRes = await anthropic.messages.create({
      model: "claude-haiku-4-5",
      max_tokens: 300,
      messages: [{
        role: "user",
        content: [
          { type: "image", source: { type: "url", url: imageUrl } },
          {
            type: "text",
            text: `This secondhand item is listed as: "${item.item_description}" in category "${item.category || "general"}".

Identify this product as specifically as possible so we can find its original retail price online.
Return ONLY valid JSON (no markdown):
{
  "product_name": "Brand Model Name (e.g. North Face Gotham III Jacket, KitchenAid Artisan 5qt Stand Mixer)",
  "search_query": "search query to find this item's NEW retail price (include brand, model, avoid secondhand sites)"
}

If you cannot identify a specific brand or model, make the best search query you can from what's visible.`,
          },
        ],
      }],
    });

    let productName = item.item_description || "Item";
    let searchQuery = `${item.item_description} retail price buy new`;

    try {
      const raw = identifyRes.content[0].type === "text" ? identifyRes.content[0].text.trim() : "";
      const parsed = JSON.parse(raw);
      if (parsed.product_name) productName = parsed.product_name;
      if (parsed.search_query) searchQuery = parsed.search_query;
    } catch (_) { /* use description-based defaults */ }

    console.log(`Item ${itemId}: identified as "${productName}", searching: "${searchQuery}"`);

    // ── Step 2: Brave Search ──
    const braveRes = await fetch(
      `https://api.search.brave.com/res/v1/web/search?q=${encodeURIComponent(searchQuery)}&count=8&safesearch=off`,
      {
        headers: {
          "Accept": "application/json",
          "Accept-Encoding": "gzip",
          "X-Subscription-Token": braveKey,
        },
      }
    );

    if (!braveRes.ok) {
      const errText = await braveRes.text();
      console.error("Brave Search error:", braveRes.status, errText);
      return json({ error: "Search service error — try again" }, 502);
    }

    const braveData = await braveRes.json();
    const webResults: Array<{ title: string; url: string; description?: string }> =
      braveData.web?.results || [];

    // ── Extract prices from search result snippets ──
    const priceRegex = /\$\s*[\d,]+(?:\.\d{1,2})?/g;

    // Skip secondhand/resale sites
    const skipDomains = ["ebay", "poshmark", "mercari", "facebook.com/marketplace",
                         "depop", "thredup", "vinted", "craigslist", "offerup"];

    const results = webResults
      .filter(r => !skipDomains.some(d => r.url.includes(d)))
      .map(r => {
        const text = `${r.title} ${r.description || ""}`;
        const matches = text.match(priceRegex) || [];
        const prices = matches
          .map(p => parseFloat(p.replace(/[$,\s]/g, "")))
          .filter(p => p > 0 && p < 10000);
        const price = prices.length > 0 ? Math.min(...prices) : null;

        let retailer = "Unknown";
        try {
          retailer = new URL(r.url).hostname.replace(/^www\./, "");
        } catch (_) { /* keep default */ }

        return {
          title: r.title,
          url: r.url,
          retailer,
          price,
          snippet: (r.description || "").slice(0, 150),
        };
      })
      .filter(r => r.price !== null)
      .slice(0, 5);

    return json({ source: "web", product_name: productName, search_query: searchQuery, results });

  } catch (err) {
    console.error("lookup-retail-price error:", err);
    return json({ error: err instanceof Error ? err.message : "Unknown error" }, 500);
  }
});
