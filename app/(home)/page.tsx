import { publicPageMetadata, SITE_DESCRIPTION, SITE_NAME } from "@/lib/site";
import Link from "next/link";
import { EditorialPhotograph } from "@/components/editorial-photograph";
import { EmptyState } from "@/components/empty-state";
import {
  OpportunityCard,
  SnapshotOpportunityLink,
} from "@/components/opportunity-card";
import { InstallPrompt } from "@/components/install-prompt";
import {
  OpportunityFilters,
  buildHref,
} from "@/components/opportunity-filters";
import { listLiveCategories } from "@/lib/data/categories";
import { listSavedOpportunityIds } from "@/lib/data/saved-opportunities";
import { getAuthenticatedUser } from "@/lib/data/supabase-auth";
import {
  OfflineAccountScope,
  OfflineCacheSeed,
} from "@/components/offline-seeds";
import {
  getPublicBrowseData,
  parseDeadlineFilter,
  parseOpportunityCategory,
  parseOpportunitySort,
  sanitizeFilterValue,
  sanitizeSearchQuery,
} from "@/lib/data/opportunities";
import {
  featuredOpportunities,
  formatResultCount,
} from "@/lib/opportunity-presentation";
import { parseGeography, parseSector } from "@/lib/taxonomy";
import { publicCacheSnapshot } from "@/lib/offline-cache";

export const revalidate = 60;

export const metadata = publicPageMetadata("/", SITE_NAME, SITE_DESCRIPTION);

const PAGE_SIZE = 12;

/** Append or update the `page` query param on a browse href, preserving any hash. */
function buildPageHref(href: string, nextPage: number): string {
  const [beforeHash, hash = ""] = href.split("#");
  const [path, query = ""] = beforeHash.split("?");
  const params = new URLSearchParams(query);
  params.set("page", String(nextPage));
  const qs = params.toString();
  return `${path}${qs ? `?${qs}` : ""}${hash ? `#${hash}` : ""}`;
}

interface HomePageProps {
  searchParams: Promise<{
    category?: string;
    sort?: string;
    q?: string;
    city?: string;
    region?: string;
    deadline?: string;
    geography?: string;
    sector?: string;
    page?: string;
  }>;
}

export default async function HomePage({ searchParams }: HomePageProps) {
  const params = await searchParams;
  const category = parseOpportunityCategory(params.category);
  const q = sanitizeSearchQuery(params.q);
  const sort = parseOpportunitySort(params.sort, q !== null);
  const city = sanitizeFilterValue(params.city);
  const region = sanitizeFilterValue(params.region);
  const deadline = parseDeadlineFilter(params.deadline);
  const geography = parseGeography(params.geography);
  const sector = parseSector(params.sector);
  const page = Math.max(1, parseInt(params.page || "1", 10) || 1);

  const [browseData, liveCategories, user] = await Promise.all([
    getPublicBrowseData({ category, sort, q, city, region, deadline, geography, sector }),
    listLiveCategories(),
    getAuthenticatedUser(),
  ]);
  const { opportunities, locations } = browseData;
  const savedIds = user
    ? await listSavedOpportunityIds(user)
    : new Set<string>();

  const isFiltered =
    category !== null ||
    q !== null ||
    city !== null ||
    region !== null ||
    deadline !== null ||
    geography !== null ||
    sector !== null;
  const now = new Date();
  const featured = isFiltered ? [] : featuredOpportunities(opportunities, now, 3);
  const browseHref = `${buildHref(category, sort, { q, city, region, deadline, geography, sector })}#opportunities`;
  const returnHref = page > 1 ? buildPageHref(browseHref, page) : browseHref;
  const visibleOpportunities = opportunities.slice(0, page * PAGE_SIZE);
  const nextOpportunity = opportunities[visibleOpportunities.length];
  const showMoreHref = nextOpportunity
    ? buildPageHref(browseHref, page + 1).replace("#opportunities", `#listing-${nextOpportunity.slug}`)
    : null;
  const resultLabel = nextOpportunity
    ? `Showing ${visibleOpportunities.length} of ${opportunities.length} opportunities`
    : formatResultCount(opportunities.length);

  return (
    <main id="main-content" tabIndex={-1} className="flex-1">
      <OfflineCacheSeed snapshot={JSON.stringify(publicCacheSnapshot(opportunities, now))} />
      {user ? <OfflineAccountScope userId={user.userId} /> : null}
      <section className="hero-dark border-b border-[var(--line)]">
        <div className="page-shell grid items-center gap-8 py-7 sm:py-9 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
          <div>
            <h1 className="hero-title font-display max-w-2xl">
              Find your next tech opportunity
            </h1>
            <p className="hero-muted mt-3 max-w-xl text-base leading-7 sm:text-lg">
              Explore internships, scholarships and competitions in Tanzania and abroad.
            </p>
            {user ? (
              <nav aria-label="Your journey" className="mt-3 flex flex-wrap gap-x-5 text-sm font-semibold text-[var(--gold)]">
                <Link href="/for-you" className="inline-flex min-h-11 items-center hover:underline">AI Match</Link>
                <Link href="/ask" className="inline-flex min-h-11 items-center hover:underline">Ask AI</Link>
                <Link href="/activity" className="inline-flex min-h-11 items-center hover:underline">Your activity</Link>
              </nav>
            ) : null}
          </div>
          <div className="hidden lg:block">
            <EditorialPhotograph photo="hall" onDark />
          </div>
        </div>
      </section>

      <section
        id="opportunities"
        aria-labelledby="opportunities-heading"
        className="scroll-mt-20"
      >
        <div className="page-shell py-5 sm:py-7">
          <div className="flex flex-wrap items-end justify-between gap-3 border-b border-[var(--line)] pb-5">
            <div>
              <h2
                id="opportunities-heading"
                className="font-display text-2xl font-semibold sm:text-3xl"
              >
                {isFiltered ? "Search results" : "Opportunity directory"}
              </h2>
              <p
                role="status"
                aria-live="polite"
                className="mt-2 text-sm text-[var(--muted)]"
              >
                {resultLabel}
              </p>
            </div>
            <p className="hidden text-xs text-[var(--muted)] sm:block">
              {sort === "relevance"
                ? "Best keyword matches first"
                : sort === "newest"
                  ? "Newest additions first"
                  : "Upcoming deadlines first"}
            </p>
          </div>
          <div className="mt-4">
            <nav aria-label="Opportunity location" className="mb-4 flex flex-wrap gap-2">
              {([
                [null, "All"],
                ["national", "Local (Tanzania)"],
                ["international", "International"],
              ] as const).map(([group, label]) => (
                <Link
                  key={group ?? "all"}
                  href={`${buildHref(category, sort, { q, city: null, region: null, deadline, geography: group, sector })}#opportunities`}
                  aria-current={geography === group ? "page" : undefined}
                  className={geography === group ? "button-primary" : "button-secondary"}
                >
                  {label}
                </Link>
              ))}
            </nav>
            <OpportunityFilters
              key={browseHref}
              activeCategory={category}
              activeSort={sort}
              activeQuery={q}
              activeCity={city}
              activeRegion={region}
              activeDeadline={deadline}
              activeGeography={geography}
              activeSector={sector}
              categories={liveCategories}
              locations={locations}
            />
            {opportunities.length === 0 ? (
              <EmptyState
                title={isFiltered ? "No matching opportunities" : "No current opportunities to show"}
                message={isFiltered ? "Try another keyword or clear your filters." : "New opportunities appear here after review."}
                actionHref={isFiltered ? "/#opportunities" : "/submit"}
                actionLabel={isFiltered ? "Clear all filters" : "Submit an opportunity"}
              />
            ) : (
              <ul className="mt-5 grid gap-5 sm:grid-cols-2 xl:grid-cols-3" aria-label="Opportunity results">
                {visibleOpportunities.map((opportunity) => (
                  <li key={opportunity.id} id={`listing-${opportunity.slug}`} className="min-w-0 scroll-mt-24">
                    <OpportunityCard
                      opportunity={opportunity}
                      now={now}
                      returnHref={returnHref}
                      isSaved={savedIds.has(opportunity.id)}
                      isAuthenticated={user !== null}
                    />
                  </li>
                ))}
              </ul>
            )}
            {showMoreHref ? (
              <div className="mt-7 flex justify-center">
                <Link href={showMoreHref} className="button-secondary">Show more opportunities</Link>
              </div>
            ) : null}
          </div>
        </div>
      </section>
      {!isFiltered && featured.length > 0 ? (
        <section aria-labelledby="featured-heading" className="border-t border-[var(--line)]">
          <div className="page-shell py-6">
            <h2 id="featured-heading" className="font-display text-2xl font-semibold">Featured opportunities</h2>
            <p className="mt-1 text-sm text-[var(--muted)]">Selected by deadline across different opportunity types.</p>
            <ul className="mt-3 grid gap-3 md:grid-cols-3">
              {featured.map((opportunity) => (
                <li key={opportunity.id} className="min-w-0 border-t border-[var(--line)]">
                  <SnapshotOpportunityLink opportunity={opportunity} now={now} returnHref={returnHref} />
                </li>
              ))}
            </ul>
          </div>
        </section>
      ) : null}
      <section aria-labelledby="trust-heading" className="border-y border-[var(--line)] bg-[var(--surface)]">
        <div className="page-shell grid gap-5 py-8 md:grid-cols-2 md:gap-10">
          <div>
            <h2 id="trust-heading" className="font-display scroll-mt-24 text-2xl font-semibold">How we check listings</h2>
            <p className="mt-2 max-w-prose text-sm leading-6 text-[var(--muted)]">
              A reviewer checks each listing before publication. Open the listing to see its source,
              deadline and any confirmed requirements for citizens or residents of Tanzania.
              Check the organizer’s terms for your circumstances before applying.
            </p>
          </div>
          <div>
            <h2 className="font-display text-2xl font-semibold">Have an opportunity to share?</h2>
            <p className="mt-2 text-sm leading-6 text-[var(--muted)]">Send an open call for people living in Tanzania to our review team.</p>
            <Link href="/submit" className="mt-1 inline-flex min-h-11 items-center text-sm font-semibold text-[var(--brand)] underline underline-offset-4">Submit an opportunity</Link>
          </div>
        </div>
      </section>
      <div className="page-shell py-4">
        <InstallPrompt />
      </div>
    </main>
  );
}
