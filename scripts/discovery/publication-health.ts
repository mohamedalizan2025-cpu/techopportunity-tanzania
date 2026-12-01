import { createClient } from "@supabase/supabase-js";
import { applyPublicOpportunityQuery, mapRowToOpportunity, OPPORTUNITY_SELECT, type OpportunityRow } from "../../lib/data/opportunities";

// Read through the same anonymous role and row mapping as the public site.
async function main() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) throw new Error("Public Supabase configuration is missing.");
  const client = createClient(url, key, { auth: { persistSession: false } });
  const { data, error } = await client.from("opportunities")
    .select(OPPORTUNITY_SELECT).eq("status", "published")
    .or(`deadline.is.null,deadline.gte.${new Date().toISOString().slice(0, 10)}`)
    .order("created_at", { ascending: false }).limit(500);
  if (error) throw new Error(`Public listing read failed: ${error.message}`);
  const corpus = ((data ?? []) as unknown as OpportunityRow[]).map(mapRowToOpportunity);
  const active = applyPublicOpportunityQuery(corpus);
  console.log(JSON.stringify({
    checkedAt: new Date().toISOString(),
    publicPublishedRowsAfterDeadlinePrefilter: corpus.length,
    visibleOnHomepage: active.length,
    excludedExpiredOrPlaceholder: corpus.length - active.length,
    sampleSlugs: active.slice(0, 5).map((item) => item.slug),
  }, null, 2));
  if (active.length === 0) {
    console.error("No active approved opportunities are visible through the public database role.");
    process.exitCode = 1;
  }
}
main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : "Publication health check failed.");
  process.exitCode = 1;
});
