import { createHash } from "node:crypto";
import { cookies } from "next/headers";
import { del, get, head, list, put } from "@vercel/blob";
import { GUEST_COOKIE, TRIAL_DAYS, TRIAL_LIMIT, validGuestId } from "../guest-trial-cookie";

async function guestPrefix() {
  const id = (await cookies()).get(GUEST_COOKIE)?.value;
  return validGuestId(id) ? `trials/${id}/` : null;
}

export async function remainingGuestUses() {
  const prefix = await guestPrefix();
  if (!prefix) return TRIAL_LIMIT;
  const { blobs } = await list({ prefix, limit: TRIAL_LIMIT });
  return Math.max(0, TRIAL_LIMIT - blobs.length);
}

export function matchReceipt(category: string | null, sector: string | null) {
  return createHash("sha256").update(JSON.stringify([category, sector])).digest("hex");
}

export async function canReadGuestMatch(slot: string | undefined, receipt: string) {
  if (slot !== "1" && slot !== "2") return false;
  const prefix = await guestPrefix();
  if (!prefix) return false;
  const blob = await get(prefix + slot, { access: "private", useCache: false });
  return blob?.statusCode === 200 && await new Response(blob.stream).text() === receipt;
}

// Each fixed pathname can be created only once, including concurrent requests
// served by different functions. Only opaque receipts are stored.
export async function reserveGuestUse(receipt: string) {
  const prefix = await guestPrefix();
  if (!prefix) return { state: "missing-cookie" } as const;
  const { blobs } = await list({ prefix, limit: TRIAL_LIMIT });
  let used = blobs.length;
  for (let slot = 1; slot <= TRIAL_LIMIT; slot++) {
    const pathname = prefix + slot;
    if (blobs.some(blob => blob.pathname === pathname)) continue;
    try {
      await put(pathname, receipt, {
        access: "private", addRandomSuffix: false, allowOverwrite: false, ttlDays: TRIAL_DAYS,
      });
      return { state: "reserved", slot, pathname, remaining: TRIAL_LIMIT - used - 1 } as const;
    } catch (error) {
      // A concurrent request may have won the slot. A storage outage must
      // surface as a retryable failure rather than grant unmetered access.
      try { await head(pathname); } catch { throw error; }
      used++;
    }
  }
  return { state: "exhausted" } as const;
}

export async function refundGuestUse(pathname: string) {
  await del(pathname);
}
