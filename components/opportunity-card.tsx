import Link from "next/link";
import { UiIcon } from "./ui-icon";
import { OpportunityCover } from "./opportunity-cover";
import { categoryLabel } from "@/lib/category-labels";
import { geographyOf } from "@/lib/taxonomy";
import { SaveOpportunityControl } from "@/components/save-opportunity-control";
import {
  formatAddedDate,
  formatCardLocation,
  formatDeadlinePresentation,
  formatTrustBadge,
  opportunityCardExcerpt,
  opportunityHref,
  sourcePresentation,
  sourceHostname,
  eligibilityPresentation,
} from "@/lib/opportunity-presentation";
import type { Opportunity } from "@/lib/types";

export function OpportunityCard({
  opportunity,
  now,
  returnHref,
  isSaved = false,
  isAuthenticated = false,
}: {
  opportunity: Opportunity;
  now?: Date;
  returnHref?: string;
  isSaved?: boolean;
  isAuthenticated?: boolean;
}) {
  const deadline = formatDeadlinePresentation(opportunity.deadline, now);
  const place = formatCardLocation(opportunity.location);
  const added = formatAddedDate(opportunity.createdAt);
  const badge = formatTrustBadge(opportunity);
  const eligibility = eligibilityPresentation(opportunity);
  const geography = geographyOf(opportunity);

  return (
    <article className="opportunity-card group">
      <div className="px-4 pt-4">
        <p className="text-xs font-semibold uppercase tracking-wider text-[var(--brand)]">
          {categoryLabel(opportunity.category)}
          {geography ? (
            <span className="font-medium normal-case tracking-normal text-[var(--muted)]">
              {" "}· {geography === "national" ? "Tanzania" : "International"}
            </span>
          ) : null}
        </p>
        <h3 className="mt-2 text-lg font-semibold leading-6 tracking-tight text-[var(--foreground)]">
          <Link
            href={opportunityHref(opportunity.slug, returnHref)}
            prefetch={false}
            className="after:absolute after:inset-0 after:rounded-md hover:text-[var(--brand)] line-clamp-2"
          >
            {opportunity.title}
          </Link>
        </h3>
        <p className="mt-1.5 text-sm text-[var(--muted)]">
          {opportunity.organization?.trim() || sourceHostname(opportunity.url) || sourcePresentation(opportunity)}
        </p>
      </div>
      <div className="mt-3 sm:order-first sm:mt-0">
        <OpportunityCover opportunity={opportunity} />
      </div>
      <div className="flex flex-1 flex-col px-4 pb-4">
        <p className="mt-3 text-sm leading-6 text-[var(--muted)] line-clamp-3">
          {opportunityCardExcerpt(opportunity.description)}
        </p>
        <ul className="mt-4 space-y-2 border-t border-[var(--line)] pt-3 text-sm leading-5 text-[var(--muted)]">
          <li className="flex items-start gap-2">
            <UiIcon
              name="pin"
              width="16"
              height="16"
              className="mt-0.5 shrink-0"
              aria-hidden="true"
            />
            <span>{place ?? "Location not specified"}</span>
          </li>
          <li className="flex items-start gap-2">
            <UiIcon
              name="clock"
              width="16"
              height="16"
              className="mt-0.5 shrink-0"
              aria-hidden="true"
            />
            <span>
              <span className={`status-label status-${deadline.state} mr-2`}>{deadline.label}</span>
              {deadline.dateLabel ? deadline.dateLabel : null}
            </span>
          </li>
          <li className="flex items-start gap-2">
            {badge ? (
              <UiIcon
                name="shield"
                width="16"
                height="16"
                className="mt-0.5 shrink-0 text-[var(--verified)]"
                aria-hidden="true"
              />
            ) : (
              <UiIcon
                name="info"
                width="16"
                height="16"
                className="mt-0.5 shrink-0"
                aria-hidden="true"
              />
            )}
            <span>{badge ? `${badge.label} · ` : ""}{eligibility.label}</span>
          </li>
        </ul>
        <div className="mt-auto flex flex-wrap items-center justify-between gap-3 pt-4">
          <div>
            <Link
              href={opportunityHref(opportunity.slug, returnHref)}
              prefetch={false}
              className="inline-flex items-center gap-2 text-sm font-semibold text-[var(--brand)] hover:underline"
            >
              View details <UiIcon name="arrow" width="16" height="16" />
            </Link>
            <span className="mt-1 block text-xs text-[var(--muted)]">
              {added}
            </span>
          </div>
          {isAuthenticated ? (
            <SaveOpportunityControl
              opportunityId={opportunity.id}
              opportunityTitle={opportunity.title}
              isSaved={isSaved}
              isAuthenticated
              returnTo={returnHref ?? "/#opportunities"}
              compact
            />
          ) : (
            <a
              href={`/login?next=${encodeURIComponent(returnHref ?? "/#opportunities")}`}
              aria-label={`Sign in to save ${opportunity.title}`}
              className="relative z-10 inline-flex min-h-11 items-center gap-2 rounded-lg border border-[var(--line-strong)] px-3 text-xs font-semibold text-[var(--muted)] hover:border-[var(--accent)]"
            >
              <UiIcon name="bookmark" width="17" height="17" /> Save
            </a>
          )}
        </div>
      </div>
    </article>
  );
}

export function SnapshotOpportunityLink({
  opportunity,
  now,
  returnHref,
}: {
  opportunity: Opportunity;
  now?: Date;
  returnHref?: string;
}) {
  const deadline = formatDeadlinePresentation(opportunity.deadline, now);
  return (
    <Link
      href={opportunityHref(opportunity.slug, returnHref)}
      prefetch={false}
      className="group flex min-h-20 items-center justify-between gap-4 rounded-md border border-transparent px-3 py-3 transition hover:border-[var(--line)] hover:bg-[var(--surface)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--primary)]"
    >
      <span className="min-w-0">
        <span className="block text-xs font-semibold text-[var(--primary-text)]">
          {categoryLabel(opportunity.category)}
        </span>
        <span className="mt-1 block text-sm font-semibold leading-5 text-[var(--foreground)] group-hover:text-[var(--primary-text)]">
          {opportunity.title}
        </span>
      </span>
      <span className="shrink-0 text-right text-xs font-medium leading-5 text-[var(--muted)]">
        {deadline.label}
        {deadline.dateLabel ? (
          <span className="block">{deadline.dateLabel}</span>
        ) : null}
      </span>
    </Link>
  );
}
