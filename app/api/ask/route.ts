import { createHash } from "node:crypto";
import { NextResponse } from "next/server";
import { answerAsk } from "@/lib/ask/service";
import { getPublicBrowseData } from "@/lib/data/opportunities";
import { getAuthenticatedUser } from "@/lib/data/supabase-auth";
import { checkOpportunityInsightRateLimit } from "@/lib/opportunity-intelligence/rate-limit";
import { ASK_QUESTION_MAX_LENGTH } from "@/lib/ask/contract";

// 4 KiB envelope: question (≤500) + bounded history (≤8 turns × 240 chars,
// ≤1200 total) + bounded slugs. Per-field caps keep worst cases small;
// the service re-sanitizes every turn and slug before use.
const MAX_REQUEST_BYTES = 4_096;
const PRIVATE_HEADERS = { "Cache-Control": "private, no-store" };

function json(body: unknown, init?: { status?: number }) {
  return NextResponse.json(body, { ...init, headers: PRIVATE_HEADERS });
}

export async function POST(request: Request) {
  let body: unknown;
  const declaredLength = Number(request.headers.get("content-length") ?? "0");
  if (declaredLength > MAX_REQUEST_BYTES) {
    return json({ error: "Request is too large." }, { status: 413 });
  }
  try {
    const reader = request.body?.getReader();
    if (!reader) return json({ error: "Invalid request body." }, { status: 400 });
    const chunks: Uint8Array[] = [];
    let bytes = 0;
    try {
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        bytes += value.byteLength;
        if (bytes > MAX_REQUEST_BYTES) {
          await reader.cancel();
          return json({ error: "Request is too large." }, { status: 413 });
        }
        chunks.push(value);
      }
    } finally {
      reader.releaseLock();
    }
    body = JSON.parse(Buffer.concat(chunks, bytes).toString("utf8"));
  } catch {
    return json({ error: "Invalid request body." }, { status: 400 });
  }
  const fields =
    body && typeof body === "object" ? (body as { question?: unknown; history?: unknown; contextSlugs?: unknown }) : null;
  const question = typeof fields?.question === "string" ? fields.question : "";
  if (question.trim().length === 0 || question.length > ASK_QUESTION_MAX_LENGTH + 100) {
    return json({ error: "Ask a question between 4 and 500 characters." }, { status: 400 });
  }
  // Ephemeral multi-turn context: arrays only if present; the service
  // strictly re-sanitizes every turn and slug (400 on structural abuse).
  const { history, contextSlugs } = fields ?? {};
  if (
    (history !== undefined && !Array.isArray(history)) ||
    (contextSlugs !== undefined && !Array.isArray(contextSlugs))
  ) {
    return json({ error: "Invalid request body." }, { status: 400 });
  }

  const user = await getAuthenticatedUser();
  const guestAddress = process.env.VERCEL === "1"
    ? request.headers.get("x-vercel-forwarded-for")?.split(",")[0]?.trim()
    : null;
  const identity = user ? `user:${user.userId}` : `guest:${guestAddress || "shared"}`;
  const rateKey = createHash("sha256").update(`ask:${identity}`).digest("hex");
  const limit = checkOpportunityInsightRateLimit(rateKey);
  if (!limit.allowed) {
    return json(
      { error: `Too many requests. Try again in ${limit.retryAfterSeconds} seconds.` },
      { status: 429 }
    );
  }

  const browse = await getPublicBrowseData({});
  const answer = await answerAsk(question, browse.opportunities, { history, contextSlugs });
  return json({ answer });
}
