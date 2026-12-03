import { geographyOf, sectorOf } from "./taxonomy";
import type { Opportunity } from "./types";

// Each card uses a licensed subject photograph selected by category and slug.
type CoverSlot =
  | "tanzania-education"
  | "tanzania-technology"
  | "tanzania-leadership"
  | "africa-education"
  | "africa-entrepreneurship"
  | "africa-technology"
  | "international-education"
  | "international-research"
  | "international-career"
  | "international-leadership"
  | "moment-competition"
  | "moment-hackathon"
  | "moment-fellowship"
  | "moment-internship"
  | "moment-scholarship"
  | "moment-conference"
  | "moment-research"
  | "moment-public-sector";

const COMMONS = "https://commons.wikimedia.org/wiki/File:";
const CC = "https://creativecommons.org/";

const PHOTOS = {
  laptop: {
    file: "thinkpad-laptop", subject: "Open ThinkPad laptop",
    author: "TAKA@P.P.R.S", source: COMMONS + "ThinkPad_Carbon_X1.jpg",
    license: "CC BY-SA 2.0", licenseUrl: CC + "licenses/by-sa/2.0/",
  },
  keyboard: {
    file: "mechanical-keyboard", subject: "Backlit mechanical keyboard",
    author: "Kurt Kaiser", source: COMMONS + "Computer_keyboard_rainbow.jpg",
    license: "CC0", licenseUrl: CC + "publicdomain/zero/1.0/",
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
  board: {
    file: "raspberry-pi-board", subject: "Raspberry Pi 4 Model B",
    author: "Laserlicht / Wikimedia Commons", source: COMMONS + "Raspberry_Pi_4_Model_B_-_Side.jpg",
    license: "CC BY-SA 4.0", licenseUrl: CC + "licenses/by-sa/4.0/",
  },
  telescope: {
    file: "meerkat-telescope", subject: "MeerKAT telescope support under construction, South Africa",
    author: "Mike Peel (www.mikepeel.net)", source: COMMONS + "SKA_site,_South_Africa_2014_48.jpg",
    license: "CC BY-SA 4.0", licenseUrl: CC + "licenses/by-sa/4.0/",
  },
} as const;

const SLOT_PHOTOS: Record<CoverSlot, readonly (keyof typeof PHOTOS)[]> = {
  "tanzania-education": ["laptop", "keyboard"],
  "tanzania-technology": ["keyboard", "board", "robot"],
  "tanzania-leadership": ["laptop", "chess"],
  "africa-education": ["laptop", "keyboard"],
  "africa-entrepreneurship": ["board", "laptop", "chess"],
  "africa-technology": ["keyboard", "robot", "board"],
  "international-education": ["laptop", "keyboard"],
  "international-research": ["telescope", "board"],
  "international-career": ["laptop", "keyboard"],
  "international-leadership": ["chess", "laptop"],
  "moment-competition": ["chess", "robot"],
  "moment-hackathon": ["robot", "keyboard", "board"],
  "moment-fellowship": ["laptop", "keyboard", "board"],
  "moment-internship": ["keyboard", "laptop"],
  "moment-scholarship": ["laptop", "keyboard"],
  "moment-conference": ["keyboard", "laptop", "robot"],
  "moment-research": ["telescope", "board"],
  "moment-public-sector": ["chess", "keyboard"],
};

type CoverCandidate = Pick<Opportunity, "category"> & {
  slug?: string | null;
  imageUrl?: string | null;
  title?: string;
  description?: string;
  location?: Opportunity["location"];
  trust?: Opportunity["trust"];
};

export function coverSlotFor(
  opportunity: CoverCandidate
): CoverSlot {
  const category = opportunity.category;
  if (category === "competition") return "moment-competition";
  if (category === "hackathon") return "moment-hackathon";
  if (category === "fellowship") return "moment-fellowship";
  if (category === "internship" || category === "jobs") return "moment-internship";
  if (category === "scholarship") return "moment-scholarship";
  if (category === "conference" || category === "tech-event" || category === "workshop")
    return "moment-conference";
  if (category === "research-call") return "moment-research";
  if (category === "public-challenge") return "moment-public-sector";
  if (category === "grant" || category === "accelerator") return "africa-entrepreneurship";

  const geography = geographyOf(opportunity as Opportunity);
  const sector = sectorOf(opportunity as Opportunity);
  if (geography === "national") {
    if (sector === "ai-data" || sector === "engineering" || sector === "cybersecurity")
      return "tanzania-technology";
    if (sector === "entrepreneurship" || sector === "finance") return "tanzania-leadership";
    return "tanzania-education";
  }
  if (geography === "international") {
    if (sector === "health" || sector === "education") return "international-education";
    if (sector === "engineering" || sector === "ai-data" || sector === "energy")
      return "international-research";
    if (sector === "finance" || sector === "entrepreneurship") return "international-career";
    return "international-leadership";
  }
  if (sector === "ai-data" || sector === "engineering") return "africa-technology";
  if (sector === "entrepreneurship" || sector === "finance") return "africa-entrepreneurship";
  return "africa-education";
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
  const photo = PHOTOS[choices[stableIndex(opportunity.slug ?? "", choices.length)]];
  return { src: `/images/editorial/${photo.file}.webp`, photo };
}

export function coverAssetFor(opportunity: CoverCandidate): string {
  return opportunityCoverFor(opportunity).src;
}

/** Registry slots still awaiting a local visual asset. */
export function pendingCoverSlots(): CoverSlot[] {
  return (Object.keys(SLOT_PHOTOS) as CoverSlot[]).filter((slot) => SLOT_PHOTOS[slot].length === 0);
}