import type { Opportunity } from "./types";

const COMMONS = "https://commons.wikimedia.org/wiki/File:";
const CC = "https://creativecommons.org/";

const PHOTOS = {
  stage: {
    file: "conference-stage",
    subject: "Conference hall set up with seating facing a stage",
    author: "PattayaPatrol",
    source: COMMONS + "DZ6_0468_Spacious_elegantly_lit_banquet_hall_set_up_with_rows_of_white-covered_chairs_facing_a_stage_ready_for_a_large_conference_or_formal_event.jpg",
    license: "CC BY-SA 4.0",
    licenseUrl: CC + "licenses/by-sa/4.0/",
  },
  workstation: {
    file: "office-workstation",
    subject: "A computer workstation beside a window",
    author: "Dejan Krsmanovic",
    source: COMMONS + "Work_at_Home_(44183005714).jpg",
    license: "CC BY 2.0",
    licenseUrl: CC + "licenses/by/2.0/",
  },
  code: {
    file: "hackathon-code",
    subject: "Code open in a laptop editor",
    author: "Marc Mueller (seven11nash)",
    source: COMMONS + "Macro_laptop_coding_(Unsplash).jpg",
    license: "CC0",
    licenseUrl: CC + "publicdomain/zero/1.0/",
  },
  workshop: {
    file: "electronics-workbench",
    subject: "Instruments and tools on an electronics workbench",
    author: "James Bastow",
    source: COMMONS + "Electronics_workbench.jpg",
    license: "CC BY-SA 2.0",
    licenseUrl: CC + "licenses/by-sa/2.0/",
  },
  reading: {
    file: "university-reading-room",
    subject: "University of Miskolc library reading room",
    author: "Szalax",
    source: COMMONS + "UM_Library_Reading_Room_01.jpg",
    license: "CC BY-SA 4.0",
    licenseUrl: CC + "licenses/by-sa/4.0/",
  },
  planning: {
    file: "project-planning-board",
    subject: "Project tasks arranged on a team planning board",
    author: "Logan Ingalls",
    source: COMMONS + "Scrum_task_board.jpg",
    license: "CC BY 2.0",
    licenseUrl: CC + "licenses/by/2.0/",
  },
  funding: {
    file: "budget-workspace",
    subject: "A calculator, notebook and laptop on a desk",
    author: "Anonymous (Unsplash)",
    source: COMMONS + "Desktop_with_laptop_and_calculator_(Unsplash).jpg",
    license: "CC0",
    licenseUrl: CC + "publicdomain/zero/1.0/",
  },
  graduation: {
    file: "graduation-tassel",
    subject: "Graduation tassel resting on a diploma",
    author: "Sgt. Jarred Woods",
    source: COMMONS + "WWII_veterans_receive_long_awaited_honor_140725-A-ZA744-012.jpg",
    license: "Public domain",
    licenseUrl: COMMONS + "WWII_veterans_receive_long_awaited_honor_140725-A-ZA744-012.jpg#Licensing",
  },
  math: {
    file: "mathematics-blackboard",
    subject: "Equations in chalk on a classroom blackboard",
    author: "Roman Mager (roman_lazygeek)",
    source: COMMONS + "Formulas_on_an_old_blackboard_(Unsplash).jpg",
    license: "CC0",
    licenseUrl: CC + "publicdomain/zero/1.0/",
  },
  science: {
    file: "microscope-lenses",
    subject: "Objective lenses on a laboratory microscope",
    author: "Shixart1985",
    source: COMMONS + "Close-up_of_the_objective_lenses_of_a_microscope.jpg",
    license: "CC BY 2.0",
    licenseUrl: CC + "licenses/by/2.0/",
  },
  trophies: {
    file: "competition-trophies",
    subject: "A row of gold trophies arranged for an award ceremony",
    author: "Grzegorz Lewandowski",
    source: "https://www.pexels.com/photo/golden-trophy-collection-displayed-in-a-row-29707905/",
    license: "Pexels License",
    licenseUrl: "https://www.pexels.com/license/",
  },
  laptop: {
    file: "thinkpad-laptop", subject: "Open ThinkPad laptop",
    author: "TAKA@P.P.R.S", source: COMMONS + "ThinkPad_Carbon_X1.jpg",
    license: "CC BY-SA 2.0", licenseUrl: CC + "licenses/by-sa/2.0/",
  },
  robot: {
    file: "robotics-mission", subject: "A LEGO Mindstorms robot ready for a mission",
    author: "Javier Leiva", source: COMMONS + "Lego_Mindstorms_EV3_Robot.jpg",
    license: "CC BY-SA 4.0", licenseUrl: CC + "licenses/by-sa/4.0/",
  },
  chess: {
    file: "chess-strategy", subject: "Wooden chess pieces in their starting positions",
    author: "Jud McCranie (Bubba73 at English Wikipedia)", source: COMMONS + "ChessStartingPosition.jpg",
    license: "CC BY-SA 3.0", licenseUrl: CC + "licenses/by-sa/3.0/",
  },
  telescope: {
    file: "meerkat-telescope", subject: "MeerKAT telescope support under construction, South Africa",
    author: "Mike Peel (www.mikepeel.net)", source: COMMONS + "SKA_site,_South_Africa_2014_48.jpg",
    license: "CC BY-SA 4.0", licenseUrl: CC + "licenses/by-sa/4.0/",
  },
} as const;

const CATEGORY_SLOTS = {
  hackathon: "moment-hackathon",
  competition: "moment-competition",
  scholarship: "moment-scholarship",
  conference: "moment-conference",
  workshop: "moment-workshop",
  internship: "moment-internship",
  fellowship: "moment-fellowship",
  grant: "moment-grant",
  "tech-event": "moment-conference",
  admissions: "moment-admissions",
  jobs: "moment-career",
  accelerator: "moment-accelerator",
  "research-call": "moment-research",
  "public-challenge": "moment-public-sector",
  other: "general",
} as const satisfies Record<Opportunity["category"], string>;

type CoverSlot = (typeof CATEGORY_SLOTS)[Opportunity["category"]];
type PhotoKey = keyof typeof PHOTOS;

const SLOT_PHOTOS: Record<CoverSlot, readonly [PhotoKey, ...PhotoKey[]]> = {
  "moment-hackathon": ["code"],
  "moment-competition": ["trophies"],
  "moment-scholarship": ["graduation"],
  "moment-conference": ["stage"],
  "moment-workshop": ["planning"],
  "moment-internship": ["workstation"],
  "moment-fellowship": ["reading", "workstation"],
  "moment-grant": ["funding"],
  "moment-admissions": ["reading"],
  "moment-career": ["workstation"],
  "moment-accelerator": ["planning"],
  "moment-research": ["reading"],
  "moment-public-sector": ["planning"],
  general: ["laptop", "workstation"],
};

type CoverCandidate = Pick<Opportunity, "category"> &
  Partial<Pick<Opportunity, "title" | "imageUrl">> & { slug?: string | null };

export function coverSlotFor(opportunity: CoverCandidate): CoverSlot {
  return CATEGORY_SLOTS[opportunity.category] ?? "general";
}

// Refine the activity only when the listing title identifies the subject.
function subjectPhoto({ title = "", category }: CoverCandidate): PhotoKey | undefined {
  if (category === "competition" || category === "hackathon" || category === "workshop") {
    if (/\bchess\b/i.test(title)) return "chess";
    if (/\bmath(?:s|ematics|ematical)?\b/i.test(title)) return "math";
    if (/\brobot(?:s|ics)?\b/i.test(title)) return "robot";
    if (/\b(?:electronics|soldering|hardware|embedded)\b/i.test(title)) return "workshop";
    if (/\b(?:coding|code|programming|software|machine learning|imagine cup)\b/i.test(title)) return "code";
  }
  if (category === "fellowship" || category === "research-call" || category === "internship") {
    if (/\b(?:astronomy|astrophysics|radio telescope)\b/i.test(title)) return "telescope";
    if (/\b(?:biology|biomedical|microbiology|molecular|microscopy|disease)\b/i.test(title)) return "science";
    if (/\b(?:startup|founders?|entrepreneurs?|entrepreneurship)\b/i.test(title)) return "planning";
  }
}

function stableIndex(value: string, length: number): number {
  let hash = 0;
  for (let i = 0; i < value.length; i += 1) {
    hash = (hash * 31 + value.charCodeAt(i)) >>> 0;
  }
  return hash % length;
}

export function opportunityCoverFor(opportunity: CoverCandidate) {
  const choices = SLOT_PHOTOS[coverSlotFor(opportunity)];
  const photo = PHOTOS[subjectPhoto(opportunity) ?? choices[stableIndex(opportunity.slug ?? "", choices.length)]];
  return { src: `/images/editorial/${photo.file}.webp`, photo };
}

export function coverAssetFor(opportunity: CoverCandidate): string {
  return opportunityCoverFor(opportunity).src;
}

/** Registry slots still awaiting a local visual asset. */
export function pendingCoverSlots(): CoverSlot[] {
  return (Object.keys(SLOT_PHOTOS) as CoverSlot[]).filter((slot) => SLOT_PHOTOS[slot].length === 0);
}