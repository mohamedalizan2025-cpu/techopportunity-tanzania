"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  decideOpportunityAction,
  rereviewPublishedOpportunityAction,
} from "@/lib/data/moderation-actions";
import type { ModerationCategoryOption } from "@/lib/data/moderation";
import {
  APPROVE_CONFIRM_TOKEN,
  initialDecisionState,
  MODERATION_REASON_MAX_LENGTH,
  MODERATION_REASON_MIN_LENGTH,
} from "@/lib/staff-form-state";
import {
  TANZANIA_MAINLAND_REGIONS,
  TANZANIA_ZANZIBAR_REGIONS,
} from "@/lib/tanzania-regions";
import type { Opportunity } from "@/lib/types";

interface OrganizationOption {
  id: string;
  name: string;
}

const selectClasses =
  "w-full rounded-lg border border-[var(--line)] bg-[var(--surface)] px-3 py-2 text-sm text-[var(--foreground)] outline-none transition-colors focus:border-[var(--primary)]";
const inputClasses = selectClasses;
const labelClasses = "block text-sm font-medium text-[var(--foreground)]";

// Known-vs-unknown hints: a prefilled value was discovered automatically
// (still worth a glance); an empty value is UNKNOWN and must only be filled
// from the official page. Never inferred by the UI.
const KNOWN_HINT_CLASSES =
  "ml-2 rounded-full border border-emerald-300 bg-emerald-50 px-2 py-0.5 text-[11px] font-medium normal-case text-emerald-800 dark:border-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-200";
const UNKNOWN_HINT_CLASSES =
  "ml-2 rounded-full border border-amber-300 bg-amber-50 px-2 py-0.5 text-[11px] font-medium normal-case text-amber-800 dark:border-amber-900 dark:bg-amber-950/40 dark:text-amber-200";

function KnownHint({ hasValue }: { hasValue: boolean }) {
  return hasValue ? (
    <span className={KNOWN_HINT_CLASSES}>known from source — verify</span>
  ) : (
    <span className={UNKNOWN_HINT_CLASSES}>unknown — check official page</span>
  );
}

function TextField({
  label,
  name,
  defaultValue,
  type = "text",
}: {
  label: string;
  name: string;
  defaultValue: string;
  type?: string;
}) {
  return (
    <label className={labelClasses}>
      {label}
      <KnownHint hasValue={defaultValue !== ""} />
      <input
        type={type}
        name={name}
        defaultValue={defaultValue}
        maxLength={name === "url" ? 500 : 300}
        className={`${inputClasses} mt-1.5`}
      />
    </label>
  );
}

export function DecisionForm({
  opportunity,
  organizations,
  nextHref,
  queueHref,
  categoryOptions,
  mode = "pending",
}: {
  opportunity: Opportunity;
  organizations: OrganizationOption[];
  /** Pre-built next-record href from the server (carries the active queue
   *  filter so the reviewer stays inside the batch). Null at queue end. */
  nextHref: string | null;
  /** Queue href preserving the active filter. */
  queueHref: string;
  categoryOptions: ModerationCategoryOption[];
  mode?: "pending" | "published";
}) {
  const [deadlinePrecision, setDeadlinePrecision] = useState(
    opportunity.deadlinePrecision === "date_time" ? "date_time" :
      opportunity.deadline ? "date" : opportunity.deadlinePrecision === "rolling" ? "rolling" : "unknown"
  );
  const timed = deadlinePrecision === "date_time";
  const [state, formAction, isPending] = useActionState(
    mode === "published"
      ? rereviewPublishedOpportunityAction
      : decideOpportunityAction,
    initialDecisionState
  );
  // Mobile decision controls are sticky at the bottom of a long form, so a
  // server-side refusal rendered only at the top would be off-screen: the
  // moderator would see the Working… spinner end and nothing else. The
  // authoritative alert stays at the top (single role="alert" for assistive
  // technology) and receive focus without scrolling, while the sticky
  // decision block echoes the same message so the reason is visible exactly
  // where the decision was made.
  const errorRef = useRef<HTMLParagraphElement>(null);
  useEffect(() => {
    if (state.status === "error") {
      errorRef.current?.focus({ preventScroll: true });
    }
  }, [state]);

  if (state.status === "success") {
    return (
      <div className="flex flex-col gap-4 rounded-lg border border-[var(--line)] bg-[var(--surface)] p-6">
        <p className="text-sm font-medium text-[var(--foreground)]">
          {state.decision === "approve" ? "Approved" : "Rejected"} —{" "}
          <span className="font-normal text-[var(--muted)]">
            {state.message}
          </span>
        </p>
        <div className="flex flex-wrap gap-3">
          {mode === "pending" && nextHref ? (
            <Link
              href={nextHref}
              autoFocus
              className="inline-flex h-10 items-center rounded-full bg-[var(--primary)] px-5 text-sm font-medium text-white transition-colors hover:bg-[var(--primary-deep)]"
            >
              Review next in queue → (Enter)
            </Link>
          ) : null}
          <Link
            href={queueHref}
            className={
              nextHref
                ? "inline-flex h-10 items-center rounded-full border border-[var(--line)] bg-[var(--surface)] px-5 text-sm font-medium text-[var(--muted)] transition-colors hover:text-[var(--foreground)]"
                : "inline-flex h-10 items-center rounded-full bg-[var(--primary)] px-5 text-sm font-medium text-white transition-colors hover:bg-[var(--primary-deep)]"
            }
          >
            {mode === "published" ? "Back to published records" : "Back to queue"}
          </Link>
          {state.decision === "approve" && state.decidedSlug ? (
            <Link
              href={`/opportunities/${state.decidedSlug}`}
              className="inline-flex h-10 items-center rounded-full border border-[var(--line)] bg-[var(--surface)] px-5 text-sm font-medium text-[var(--muted)] transition-colors hover:text-[var(--foreground)]"
            >
              View public page ↗
            </Link>
          ) : null}
        </div>
      </div>
    );
  }

  return (
    <form id="decision-form" action={formAction} className="flex flex-col gap-5">
      {state.status === "error" && state.message !== null ? (
        <p
          ref={errorRef}
          role="alert"
          tabIndex={-1}
          className="rounded-lg border border-red-300 bg-red-50 p-3 text-sm text-red-700 dark:border-red-900 dark:bg-red-950/40 dark:text-red-300"
        >
          {state.message}
        </p>
      ) : null}

      <input type="hidden" name="opportunityId" value={opportunity.id} />

      <fieldset className="flex flex-col gap-3 rounded-lg border border-[var(--line)] bg-[var(--surface)] p-4">
        <legend className="px-1 text-xs font-semibold uppercase tracking-wide text-[var(--muted)]">
          Opportunity
        </legend>
        <label className={labelClasses}>
          Title
          <KnownHint hasValue={true} />
          <input
            type="text"
            name="title"
            defaultValue={opportunity.title}
            maxLength={200}
            required
            className={`${inputClasses} mt-1.5`}
          />
        </label>
        <label className={labelClasses}>
          Category
          <KnownHint hasValue={true} />
          <select name="category" defaultValue={opportunity.category} className={`${selectClasses} mt-1.5`}>
            {categoryOptions.map((option) => (
              <option key={option.slug} value={option.slug}>
                {option.label}
              </option>
            ))}
          </select>
        </label>
        <label className={labelClasses}>
          Description
          <KnownHint hasValue={opportunity.description.trim() !== ""} />
          <textarea
            name="description"
            defaultValue={opportunity.description}
            rows={6}
            maxLength={10000}
            required
            className={`${inputClasses} mt-1.5`}
          />
        </label>
        <label className={labelClasses}>
          Official URL
          <KnownHint hasValue={true} />
          <input
            type="url"
            name="url"
            defaultValue={opportunity.url}
            maxLength={500}
            required
            className={`${inputClasses} mt-1.5`}
          />
        </label>
      </fieldset>

      <fieldset className="flex flex-col gap-3 rounded-lg border border-[var(--line)] bg-[var(--surface)] p-4">
        <legend className="px-1 text-xs font-semibold uppercase tracking-wide text-[var(--muted)]">
          Organizer
        </legend>
        <label className={labelClasses}>
          Organization{" "}
          <span className="font-normal text-[var(--muted)]">(only when verified)</span>
          <KnownHint hasValue={opportunity.organizationId != null} />
          <select
            name="organizationId"
            defaultValue={opportunity.organizationId ?? ""}
            className={`${selectClasses} mt-1.5`}
          >
            <option value="">No organization (organizer stays unknown)</option>
            {organizations.map((org) => (
              <option key={org.id} value={org.id}>
                {org.name}
              </option>
            ))}
          </select>
        </label>
      </fieldset>

      <fieldset className="flex flex-col gap-3 rounded-lg border border-[var(--line)] bg-[var(--surface)] p-4">
        <legend className="px-1 text-xs font-semibold uppercase tracking-wide text-[var(--muted)]">
          Location — only what the official source confirms
        </legend>
        <TextField label="Venue" name="venue_name" defaultValue={opportunity.location?.venueName ?? ""} />
        <TextField label="Address" name="address" defaultValue={opportunity.location?.address ?? ""} />
        <TextField label="City" name="city" defaultValue={opportunity.location?.city ?? ""} />
        <TextField
          label="Country (worldwide — leave empty when unverified)"
          name="country"
          defaultValue={opportunity.trust?.countryVerification === "unknown" ? "" : opportunity.location?.country ?? ""}
        />
        <label className={labelClasses}>
          Country verification
          <select
            name="country_verification"
            defaultValue={opportunity.trust?.countryVerification ?? "unknown"}
            className={`${selectClasses} mt-1.5`}
          >
            <option value="unknown">Unknown — do not use country as evidence</option>
            <option value="verified_tanzania">Verified Tanzania</option>
            <option value="verified_other">Verified other geography</option>
          </select>
        </label>
        <TextField
          label="Country evidence (optional unless verified)"
          name="country_evidence"
          defaultValue={opportunity.trust?.countryEvidence ?? ""}
        />
        <label className={labelClasses}>
          Region
          <KnownHint hasValue={(opportunity.location?.region ?? "") !== ""} />
          <select
            name="region"
            defaultValue={opportunity.location?.region ?? ""}
            className={`${selectClasses} mt-1.5`}
          >
            <option value="">Not specified</option>
            <optgroup label="Mainland Tanzania">
              {TANZANIA_MAINLAND_REGIONS.map((region) => (
                <option key={region} value={region}>
                  {region}
                </option>
              ))}
            </optgroup>
            <optgroup label="Zanzibar">
              {TANZANIA_ZANZIBAR_REGIONS.map((region) => (
                <option key={region} value={region}>
                  {region}
                </option>
              ))}
            </optgroup>
          </select>
        </label>
      </fieldset>

      <fieldset className="flex flex-col gap-3 rounded-lg border border-[var(--line)] bg-[var(--surface)] p-4">
        <legend className="px-1 text-xs font-semibold uppercase tracking-wide text-[var(--muted)]">
          Deadline
        </legend>
        <TextField
          key={timed ? "instant" : "date"}
          label={timed ? "Application deadline with UTC offset (e.g. 2027-01-21T23:59:00+01:00)" : "Application deadline"}
          name="deadline"
          type={timed ? "text" : "date"}
          defaultValue={(timed ? opportunity.deadline : opportunity.deadline?.slice(0, 10)) ?? ""}
        />
        <label className={labelClasses}>
          Deadline precision
          <select
            name="deadline_precision"
            value={deadlinePrecision}
            onChange={(event) => setDeadlinePrecision(event.target.value)}
            className={`${selectClasses} mt-1.5`}
          >
            <option value="unknown">Unknown</option>
            <option value="date">Date from source</option>
            <option value="date_time">Exact date and time from source</option>
            <option value="rolling">Rolling / no fixed deadline</option>
          </select>
        </label>
        {timed && <TextField label="Source timezone (if given)" name="deadline_timezone" defaultValue={opportunity.deadlineTimezone ?? ""} />}
        <TextField
          label={
            mode === "published"
              ? "Deadline evidence (required for a known or rolling deadline)"
              : "Deadline evidence (optional)"
          }
          name="deadline_evidence"
          defaultValue={opportunity.deadlineEvidence ?? ""}
        />
      </fieldset>

      <fieldset className="flex flex-col gap-3 rounded-lg border border-[var(--line)] bg-[var(--surface)] p-4">
        <legend className="px-1 text-xs font-semibold uppercase tracking-wide text-[var(--muted)]">
          {mode === "published"
            ? "Publication trust gate — complete evidence required"
            : "Publication trust gate — evidence optional"}
        </legend>
        <p className="text-xs text-[var(--muted)]">
          {mode === "published"
            ? "Keeping this record published requires the complete current evidence contract. Missing evidence fails the re-review."
            : "You can approve without these fields. Missing evidence is stored as unknown and keeps the record out of AI Match and other verified-only features."}
        </p>
        <TextField
          label={
            mode === "published"
              ? "Why this is a technology/research opportunity"
              : "Why this is a technology/research opportunity (optional)"
          }
          name="relevance_evidence"
          defaultValue={opportunity.trust?.relevanceEvidence ?? ""}
        />
        <label className={labelClasses}>
          Access from Tanzania
          <select
            name="eligibility"
            defaultValue={opportunity.trust?.eligibilityDecision ?? "unknown"}
            className={`${selectClasses} mt-1.5`}
          >
            <option value="unknown">
              {mode === "published"
                ? "Unknown — cannot keep this published"
                : "Unknown — approve anyway (stored as unknown)"}
            </option>
            <option value="tanzanians_eligible">Verified: Tanzanians may apply</option>
            <option value="tanzania_residents_eligible">Verified: Tanzania residents may apply</option>
            <option value="tanzanians_not_eligible">Rejected: Tanzanians may not apply</option>
          </select>
        </label>
        <TextField
          label={
            mode === "published"
              ? "Exact eligibility evidence"
              : "Exact eligibility evidence (optional unless verified)"
          }
          name="eligibility_evidence"
          defaultValue={opportunity.trust?.eligibilityEvidence ?? ""}
        />
      </fieldset>

      {mode === "pending" ? (
        <fieldset className="flex flex-col gap-3 rounded-lg border border-red-200 bg-red-50/60 p-4 dark:border-red-950 dark:bg-red-950/20">
          <legend className="px-1 text-xs font-semibold uppercase tracking-wide text-red-700 dark:text-red-300">
            Rejection audit
          </legend>
          <label className={labelClasses}>
            Rejection reason{" "}
            <span className="font-normal text-[var(--muted)]">
              (required when rejecting)
            </span>
            <textarea
              name="rejectionReason"
              rows={3}
              maxLength={MODERATION_REASON_MAX_LENGTH}
              placeholder={`State the evidence-based reason (${MODERATION_REASON_MIN_LENGTH}-${MODERATION_REASON_MAX_LENGTH} characters).`}
              className={`${inputClasses} mt-1.5`}
            />
          </label>
          <p className="text-xs text-[var(--muted)]">
            Approval ignores this field. A rejection cannot be saved without a specific reason, and the reason is retained with the actor and decision time.
          </p>
        </fieldset>
      ) : null}

      {/* Decision controls stay reachable at the bottom of long records;
          they submit the same form (no duplicated state). The server's
          refusal is echoed here (visual duplicate; the top alert carries the
          single role="alert") so a phone-sized moderator who just tapped a
          decision immediately sees WHY it failed without scrolling. */}
      <div
        id="decision-controls"
        className="sticky bottom-0 -mx-6 mt-2 flex flex-col gap-3 border-t border-[var(--line)] bg-[var(--background)] px-6 py-4"
      >
        {state.status === "error" && state.message !== null ? (
          <p
            aria-hidden="true"
            className="rounded-lg border border-red-300 bg-red-50 p-3 text-sm font-medium text-red-700 dark:border-red-900 dark:bg-red-950/40 dark:text-red-300"
          >
            {state.message}
          </p>
        ) : null}
        {/* Human confirmation — no blind publish. The server refuses any
            approval without this exact token; rejecting ignores it. */}
        <label className="flex cursor-pointer items-start gap-2.5 text-sm text-[var(--foreground)]">
          <input
            type="checkbox"
            name="confirm"
            value={APPROVE_CONFIRM_TOKEN}
            className="mt-1 h-4 w-4 shrink-0 accent-[var(--accent)]"
          />
          <span>
            I verified this record against the official source
            {mode === "published"
              ? " and it still satisfies the publication contract"
              : " and every field above reflects that source"}
            . Required before approving.
          </span>
        </label>
        <div className="flex flex-wrap gap-3">
        <button
          type="submit"
          form="decision-form"
          name={mode === "pending" ? "decision" : undefined}
          value={mode === "pending" ? "approve" : undefined}
          disabled={isPending}
          className="inline-flex h-11 items-center justify-center rounded-full bg-[var(--accent)] px-6 text-sm font-medium text-white transition-colors hover:bg-[var(--accent-strong)] disabled:cursor-not-allowed disabled:opacity-60"
        >
          {isPending
            ? "Working…"
            : mode === "published"
              ? "Save verified re-review"
              : "Save review & approve"}
        </button>
        {mode === "pending" ? (
          <button
            type="submit"
            form="decision-form"
            name="decision"
            value="reject"
            disabled={isPending}
            className="inline-flex h-11 items-center justify-center rounded-full border border-red-300 bg-[var(--surface)] px-6 text-sm font-medium text-red-700 transition-colors hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-60 dark:border-red-900 dark:text-red-300 dark:hover:bg-red-950/40"
          >
            Reject (keeps record as discovered)
          </button>
        ) : null}
        </div>
      </div>

      <p className="text-xs text-[var(--muted)]">
        {mode === "published"
          ? "This action keeps the record published only when the complete current trust contract passes. Use the separate unpublish control when evidence is insufficient."
          : "Approval requires only a title, category, description, and official URL. Other fields are optional — missing evidence is stored as unknown. Rejecting keeps the record exactly as discovered."}
      </p>
    </form>
  );
}
