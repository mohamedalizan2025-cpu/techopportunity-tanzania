# Discovery and publication recovery

The December 1, 2026 monitor report identifies missing executions, not a source
parser failure. Its last retained successful external discovery slot was
November 21 at 06:17 UTC, about 241 hours before evaluation. Native discovery
was disabled by the external-scheduler repository variable. Keep the monitor's
nonzero exit for missed runs: it is reporting a real outage.

## Release order

1. Inspect the target column and constraints first. Apply `0025_resident_eligibility_enum.sql` and commit it before applying
   `0026_resident_eligibility_constraint.sql`. PostgreSQL requires the new enum
   value to be committed before use. Existing rows and evidence remain intact.
   The December 1 live preflight found a text column, not the historical enum;
   0025 therefore does nothing on that installation. It fails for unexpected
   column types. 0026 requires the existing named check and changes it in a
   transaction with a bounded lock wait. The prior check permits `unknown`,
   `tanzanians_eligible`, and `tanzanians_not_eligible`; this definition is the
   bounded schema recovery baseline. No listing data is rewritten.
2. Release the application and discovery workflow together. Discovery checks
   enum availability before acquisition and reports missing migrations clearly.
3. Dispatch `Discovery sync` manually on the released branch. New discoveries
   remain pending until a moderator approves them.
4. Inspect the worker's health artifact for source successes and pending inserts.
   Approve a current opportunity with its official eligibility evidence and
   check the homepage, public detail, and published-management dashboard.
5. Run `node --env-file=.env.local --import tsx scripts/discovery/publication-health.ts`.
   It reads with the public anonymous role and fails if no active approved
   opportunities are visible. It prints counts and sample slugs, never credentials.
6. Observe subsequent scheduled runs and the health monitor. A successful manual
   run alone does not prove the two-hour schedule is restored.

Native cron now remains enabled as recovery. A retained successful external
worker completed in the last 30 minutes suppresses duplicate native work;
missing, stale, failed, or zero-success evidence allows recovery. Both lanes
retain the shared non-cancelling concurrency group and verification gates.
GitHub cron delivery remains best-effort. Investigate the external Cloudflare
worker separately: check scheduled invocation logs and GitHub dispatch HTTP
status, its token validity/Actions-write access, and configured repository/ref.
The monitor report alone cannot identify which external component failed.

## Eligibility and publication

`tanzanians_eligible` preserves citizenship-based evidence.
`tanzania_residents_eligible` records explicit eligibility for people residing
in Tanzania without asserting Tanzanian nationality. Nationality and other
restrictions stay in the evidence for review and applicant decisions. A venue,
source country, or the word "global" alone proves neither decision.

The new resident decision passes the shared approval, geography, public
presentation and AI trust paths. Unknown eligibility remains unknown.
Human approval refreshes the homepage, detail, moderation record and published
management. Expired and placeholder records stay out of active public browsing.
The database removes old deadlines before the 500-row browse cap so old inventory
cannot crowd current approvals out of the homepage.

## Observed live baseline

The public-role check during implementation returned 14 published records,
of which five survived active public browsing. Nine were expired or placeholders.
This is evidence that public reads work, not proof of a restored discovery schedule.

On December 1, the final check returned five published rows after the date
prefilter, of which three were active real listings; their links also appeared
in the deployed homepage HTML. Inventory counts change as deadlines pass.

## December 1 moderation recovery

Completed 30 individual pending-record approvals through the authenticated staff
review form. Each record was checked against its official source; descriptions,
URLs, eligibility evidence, categories and unsupported deadlines were corrected
before approval. The final nine decisions were also confirmed as `published`
through the anonymous public API. The publication-health check then reported
33 active opportunities (35 deadline-prefiltered rows, two excluded).

Manually submitted and approved the additional local MAKISATU 2026 call:
`7f0aed48-ff5b-4e42-9e44-c4d2caac5fbf`. Its public status was confirmed separately.
Official source: https://makisatu.costech.or.tz/costech/makisatu/ . The current
official portal and guidelines show the call as open without a closing date;
the listing leaves the deadline unknown and asks applicants to confirm intake.
The call explicitly requires Tanzanian citizenship, which must not be broadened
to every resident merely because the programme is local.

Homepage source now offers All, Local (Tanzania), and International browse links
using the existing evidence-based geography filter. These frontend changes and
the pipeline/resident migrations above still require release; live moderation
decisions are already saved independently of that release.

## December 2 migration verification

Hosted staging remains paused and untouched. Its resume operation was declined
because it restores the paused-state snapshot. Instead, migrations 0025 and
0026 passed in a disposable, network-isolated PostgreSQL 17 container with
synthetic text and enum schemas. The local verification script is
`scripts/verification/resident-migration-local.ps1`; it verifies existing-row
preservation, unchanged RLS, resident acceptance, invalid-value/evidence refusal,
and atomic rollback on a forced constraint-validation failure.

Applied 0025 and 0026 separately to the confirmed production project
`jltuufukcwztugvojwjd` via its authenticated SQL editor. Both succeeded.
Before and after, the complete opportunities-table row snapshot was identical:
488 rows, aggregate MD5 `d3b135d5f7fd58e6f754ce04e1982ea5` (ordered JSON rows).
The eligibility column remains text, RLS remains enabled, and the original
eligibility-evidence constraint remains unchanged. The allowed-value constraint
now additionally accepts `tanzania_residents_eligible`. No rows were rewritten
or deleted. This bounded schema proof does not claim a full private-data backup
or restore drill.

## December 3 schedule and source recovery

The last observed external dispatch before the outage was November 21 at 06:17 UTC. The original scheduler token had a November 22 expiration. Restore the existing Cloudflare Worker secret `GITHUB_TOKEN` with a GitHub fine-grained token scoped to this repository with Actions read/write. Record its next renewal date. The Worker cron is `17 */2 * * *` UTC. GitHub's native cron can run when external delivery is missing.

The native fallback checks for a completed external worker in the same nominal slot. A manual or push run does not reserve an external slot. The monitor requires three recent consecutive successful Cloudflare slots for external cadence proof. A manual sync can verify worker behavior immediately.

Run summaries now report local and international publisher coverage with sources attempted, successful fetches, candidates, qualified candidates and pending inserts. A completed search can have zero new inserts when calls are duplicates or fail qualification. The UDSM announcements and NM-AIST events adapters also read up to five official detail pages per source per run. Country of publication is recorded for coverage only. Applicant eligibility still comes from the listing evidence.
