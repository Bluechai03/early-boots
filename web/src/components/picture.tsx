import Image from "next/image";
import type { StrapiImage } from "@/lib/strapi";

/** How wide the large photo on a hike page is. The cards load the same file early. */
export const HERO_SIZES = "100vw";

type Props = { image: StrapiImage; sizes: string; className?: string; alt?: string; first?: boolean };

/** A photo from Strapi that fills its box and keeps the important part in view. */
export function Picture({ image, sizes, className, alt, first }: Props) {
  const { x, y } = image.focalPoint ?? { x: 50, y: 50 };
  return (
    <Image
      src={image.url}
      alt={alt ?? image.alternativeText ?? ""}
      fill
      sizes={sizes}
      className={className}
      style={{
        objectFit: "cover",
        objectPosition: `${x}% ${y}%`,
        // A tiny copy that shows until a large photo arrives.
        ...(first && image.formats?.thumbnail && {
          background: `url(${image.formats.thumbnail.url}) ${x}% ${y}% / cover`,
        }),
      }}
      {...(first && { loading: "eager", fetchPriority: "high" })}
    />
  );
}
