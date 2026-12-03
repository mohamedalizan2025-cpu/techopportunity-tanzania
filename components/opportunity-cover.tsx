import Image from "next/image";
import { opportunityCoverFor } from "@/lib/cover-registry";
import type { Opportunity } from "@/lib/types";

export function OpportunityCover({
  opportunity,
  className,
}: {
  opportunity: Pick<Opportunity, "category" | "slug" | "imageUrl"> & Partial<Opportunity>;
  className?: string;
}) {
  const { src, photo } = opportunityCoverFor(opportunity);

  return (
    <figure>
      <div className="opportunity-card-cover relative aspect-video overflow-hidden rounded-t-lg bg-[var(--surface)]">
        <Image
          src={src}
          alt=""
          fill
          sizes="(max-width: 640px) 100vw, (max-width: 1200px) 50vw, 600px"
          className={`object-cover transition duration-500 group-hover:scale-[1.025] ${className ?? ""}`}
          unoptimized={!photo}
        />
      </div>
      {photo && (
        <figcaption className="px-4 pt-2 text-xs leading-5 text-[var(--muted)]">
          Illustrative photo crop ·{" "}
          <a href={photo.source} className="relative z-10 underline" title={photo.subject}>{photo.author}</a>
          {" · "}
          <a href={photo.licenseUrl} className="relative z-10 underline">{photo.license}</a>
        </figcaption>
      )}
    </figure>
  );
}
