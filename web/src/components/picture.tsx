import Image from "next/image";
import type { StrapiImage } from "@/lib/strapi";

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
      style={{ objectFit: "cover", objectPosition: `${x}% ${y}%` }}
      {...(first && { loading: "eager", fetchPriority: "high" })}
    />
  );
}
