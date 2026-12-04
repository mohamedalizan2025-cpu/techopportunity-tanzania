"use server";

import { redirect } from "next/navigation";
import { parseOpportunityCategory } from "./opportunities";
import { parseSector } from "../taxonomy";
import { getAuthenticatedUser } from "./supabase-auth";
import { matchReceipt, reserveGuestUse } from "./guest-trial";

export async function findGuestMatches(form: FormData) {
  if (await getAuthenticatedUser()) redirect("/for-you");
  const category = parseOpportunityCategory(String(form.get("category") ?? ""));
  const sector = parseSector(String(form.get("sector") ?? ""));
  const params = new URLSearchParams();
  if (category) params.set("category", category);
  if (sector) params.set("sector", sector);
  const result = await reserveGuestUse(matchReceipt(category, sector)).catch(() => null);
  if (result?.state === "exhausted") redirect("/login?next=%2Ffor-you");
  if (result?.state !== "reserved") {
    params.set("trialError", result?.state === "missing-cookie" ? "cookies" : "unavailable");
  } else {
    params.set("trial", String(result.slot));
  }
  redirect(`/for-you?${params}`);
}
