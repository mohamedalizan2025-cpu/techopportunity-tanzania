import type { Metadata } from "next";
import { publicPageMetadata } from "@/lib/site";
import Link from "next/link";
import { AskForm } from "@/components/ask-form";
import { ASK_FAQ } from "@/lib/ask/knowledge";
import { getAuthenticatedUser } from "@/lib/data/supabase-auth";
import { remainingGuestUses } from "@/lib/data/guest-trial";

export const metadata: Metadata = publicPageMetadata(
  "/ask",
  "Ask Tech Opportunity",
  "Answers about opportunities, eligibility and trust information, application tracking, and using Tech Opportunity — grounded in verified information."
);

export default async function AskPage() {
  const remaining = await getAuthenticatedUser() ? null : await remainingGuestUses().catch(() => null);
  return (
    <main
      id="main-content"
      tabIndex={-1}
      className="flex-1 bg-[var(--background)]"
    >
      <section className="border-b border-[var(--line)] bg-[var(--hero)]">
        <div className="mx-auto w-full max-w-3xl px-5 py-8 sm:px-8 sm:py-10">
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-[var(--accent-strong)]">
            Talk to AI · grounded answers
          </p>
          <h1 className="font-display mt-3 text-3xl font-semibold tracking-[-0.04em] text-[var(--foreground)] sm:text-4xl">
            Ask Tech Opportunity
          </h1>
          <p className="mt-4 max-w-2xl text-base leading-7 text-[var(--muted)]">
            Ask about opportunities or how Tech Opportunity works. Answers
            use verified information only — including what is still
            unknown — and never decide eligibility or predict selection.
          </p>
          <AskForm initialRemaining={remaining} />
        </div>
      </section>

      <section aria-labelledby="ask-help-heading">
        <div className="mx-auto w-full max-w-3xl px-5 py-8 sm:px-8 sm:py-10">
          <h2
            id="ask-help-heading"
            className="text-2xl font-semibold text-[var(--foreground)]"
          >
            Common answers
          </h2>
          <p className="mt-2 text-sm leading-6 text-[var(--muted)]">
            Read instantly, no account needed.
          </p>
          <ul className="mt-6 divide-y divide-[var(--line)] rounded-md border border-[var(--line)] bg-[var(--surface)]">
            {ASK_FAQ.map((entry) => (
              <li key={entry.id}>
                <details className="group px-5 py-3">
                  <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-3 text-sm font-semibold text-[var(--foreground)] [&::-webkit-details-marker]:hidden">
                    {entry.title}
                    <span aria-hidden="true" className="shrink-0 text-[var(--muted)] transition group-open:rotate-180">
                      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <polyline points="6 9 12 15 18 9" />
                      </svg>
                    </span>
                  </summary>
                  <p className="pt-1 pb-1 text-sm leading-6 text-[var(--muted)]">
                    {entry.body}
                  </p>
                  <p className="pb-2 text-xs leading-5 text-[var(--muted)]">
                    See:{" "}
                    {entry.routes.map((route, index) => (
                      <span key={route}>
                        {index > 0 ? " · " : null}
                        <Link
                          href={route}
                          className="font-semibold text-[var(--accent-strong)] underline-offset-2 hover:underline"
                        >
                          {route}
                        </Link>
                      </span>
                    ))}
                  </p>
                </details>
              </li>
            ))}
          </ul>
        </div>
      </section>
    </main>
  );
}
