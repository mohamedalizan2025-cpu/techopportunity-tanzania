import { geographyOf, sectorOf } from "./taxonomy";
import type { Opportunity } from "./types";

// Cards prefer the organizer image when supplied. Otherwise the category and
// slug select a licensed illustrative photograph with its attribution.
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
  lab: {
    file: "patandi-computer-lab", subject: "Patandi school computer lab, Tanzania",
    author: "Gidion Kubilu", source: COMMONS + "Wiki4Inclusion_Tanzania_club_members_at_Patandi_Maalum_Sec._School_Computer_lab.jpg",
    license: "CC0", licenseUrl: CC + "publicdomain/zero/1.0/",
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
  centre: {
    file: "nyerere-convention-centre", subject: "Julius Nyerere International Convention Centre, Dar es Salaam",
    author: "Prof. Chen Hualin", source: COMMONS + "Julius_Nyerere_International_Convention_Centre.jpg",
    license: "CC BY-SA 3.0", licenseUrl: CC + "licenses/by-sa/3.0/",
  },
  editathon: {
    file: "buni-editathon", subject: "Wikipedia editathon at Buni Innovation Hub, 2018",
    author: "Jadnapac", source: COMMONS + "Wikipedia_Editathon_Tanzania_2018.jpg",
    license: "CC BY-SA 4.0", licenseUrl: CC + "licenses/by-sa/4.0/",
  },
  campus: {
    file: "udsm-nkrumah-exterior", subject: "Nkrumah Hall, University of Dar es Salaam",
    author: "Alexander Landfair", source: COMMONS + "Nkrumah.JPG",
    license: "Public domain", licenseUrl: COMMONS + "Nkrumah.JPG#Licensing",
  },
} as const;

const SLOT_PHOTOS: Record<CoverSlot, readonly (keyof typeof PHOTOS)[]> = {
  "tanzania-education": ["campus", "lab"],
  "tanzania-technology": ["lab", "board"],
  "tanzania-leadership": ["editathon", "centre"],
  "africa-education": ["campus", "lab"],
  "africa-entrepreneurship": ["editathon", "centre"],
  "africa-technology": ["board", "telescope"],
  "international-education": ["campus", "lab"],
  "international-research": ["telescope", "board"],
  "international-career": ["lab", "editathon"],
  "international-leadership": ["editathon", "centre"],
  "moment-hackathon": ["board", "lab"],
  "moment-fellowship": ["editathon", "campus", "centre"],
  "moment-internship": ["lab", "board"],
  "moment-scholarship": ["campus", "lab"],
  "moment-conference": ["centre", "editathon"],
  "moment-research": ["telescope", "board"],
  "moment-public-sector": ["centre", "campus"],
};

/**
 * Check if a URL is a safe, absolute https URL suitable for direct use.
 * This is a lightweight check; the discovery pipeline validates more
 * thoroughly at insert time.
 */
function isSafeImageUrl(url: string | null | undefined): boolean {
  if (!url) return false;
  try {
    const parsed = new URL(url);
    return parsed.protocol === "https:" && parsed.hostname.length > 0;
  } catch {
    return false;
  }
}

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
  if (category === "hackathon" || category === "competition") return "moment-hackathon";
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
  if (opportunity.imageUrl && isSafeImageUrl(opportunity.imageUrl)) {
    return { src: opportunity.imageUrl, photo: null };
  }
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