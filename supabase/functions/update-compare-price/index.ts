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

async function getShopifyAccessToken(shopifyStore: string): Promise<string> {
  const staticToken = Deno.env.get("SHOPIFY_ADMIN_API_TOKEN");
  if (staticToken) return staticToken;
  const clientId = Deno.env.get("SHOPIFY_CLIENT_ID");
  const clientSecret = Deno.env.get("SHOPIFY_CLIENT_SECRET");
  if (!clientId || !clientSecret) throw new Error("No Shopify auth credentials configured");
  const res = await fetch(`https://${shopifyStore}/admin/oauth/access_token`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ client_id: clientId, client_secret: clientSecret, grant_type: "client_credentials" }),
  });
  if (!res.ok) throw new Error(`Token exchange failed: ${res.status} ${await res.text()}`);
  return (await res.json()).access_token;
}


// ── Caller must be signed-in staff (functions are deployed with --no-verify-jwt) ──
// Role comes from app_metadata (only the server can write it); user_metadata is user-editable, so it is ignored.
const STAFF_ROLES = ["admin", "ambassador"];
async function requireStaff(supabase: any, req: Request): Promise<string | null> {
  const token = (req.headers.get("Authorization") ?? "").replace(/^Bearer\s+/i, "");
  if (!token) return "Unauthorized";
  const { data } = await supabase.auth.getUser(token);
  const user = data?.user;
  if (!user) return "Unauthorized";
  return STAFF_ROLES.includes(user.app_metadata?.role) ? null : "Forbidden";
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const shopifyStore = Deno.env.get("SHOPIFY_STORE_DOMAIN");

    if (!shopifyStore) return json({ error: "SHOPIFY_STORE_DOMAIN not configured" }, 500);

    const supabase = createClient(supabaseUrl, serviceKey);

    const denied = await requireStaff(supabase, req);
    if (denied) return json({ error: denied }, denied === "Unauthorized" ? 401 : 403);

    const body = await req.json();
    const { itemId, compareAtPrice } = body;

    if (!itemId) return json({ error: "itemId required" }, 400);
    if (compareAtPrice !== null && (typeof compareAtPrice !== "number" || compareAtPrice <= 0)) {
      return json({ error: "compareAtPrice must be a positive number or null to clear it" }, 400);
    }

    // ── Fetch item to get Shopify IDs ──
    const { data: item, error: itemErr } = await supabase
      .from("donation_items")
      .select("id, shopify_product_id, shopify_variant_id, retail_price, status")
      .eq("id", itemId)
      .maybeSingle();

    if (itemErr || !item) return json({ error: "Item not found" }, 404);
    if (!item.shopify_variant_id) return json({ error: "Item has no Shopify variant — publish it first" }, 400);
    if (item.status !== "listed") return json({ error: "Only listed items can be updated" }, 400);

    // Guard: compare_at_price must be greater than retail price (Shopify requirement)
    if (compareAtPrice !== null && item.retail_price !== null && compareAtPrice <= item.retail_price) {
      return json({
        error: `Original retail price ($${compareAtPrice}) must be higher than the listing price ($${item.retail_price})`,
      }, 400);
    }

    // ── Get Shopify access token ──
    const accessToken = await getShopifyAccessToken(shopifyStore);

    // ── Update Shopify variant ──
    const shopifyRes = await fetch(
      `https://${shopifyStore}/admin/api/2024-10/variants/${item.shopify_variant_id}.json`,
      {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          "X-Shopify-Access-Token": accessToken,
        },
        body: JSON.stringify({
          variant: {
            id: parseInt(item.shopify_variant_id),
            compare_at_price: compareAtPrice !== null ? compareAtPrice.toFixed(2) : null,
          },
        }),
      }
    );

    if (!shopifyRes.ok) {
      const errBody = await shopifyRes.text();
      console.error("Shopify update error:", shopifyRes.status, errBody);
      return json({ error: "Shopify update failed", details: errBody }, shopifyRes.status);
    }

    // ── Update local DB ──
    const { error: dbErr } = await supabase
      .from("donation_items")
      .update({ compare_at_price: compareAtPrice })
      .eq("id", itemId);

    if (dbErr) {
      console.warn("DB update failed (Shopify already updated):", dbErr.message);
      return json({ success: true, warning: "Shopify updated but local DB save failed: " + dbErr.message });
    }

    console.log(`Item ${itemId}: compare_at_price set to ${compareAtPrice}`);
    return json({ success: true, compare_at_price: compareAtPrice });

  } catch (err) {
    console.error("update-compare-price error:", err);
    return json({ error: err instanceof Error ? err.message : "Unknown error" }, 500);
  }
});
