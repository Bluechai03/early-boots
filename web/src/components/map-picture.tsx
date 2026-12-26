import { getImageProps } from "next/image";
import type { StrapiImage } from "@/lib/strapi";

/** A map picture inside an SVG, resized by Next.js. It loads at twice the given width, for sharp screens. */
export function MapPicture({ image, shownAt }: { image: StrapiImage; shownAt: number }) {
  const { props } = getImageProps({ src: image.url, alt: "", width: shownAt, height: shownAt });
  return <image href={props.src} width={image.width} height={image.height} />;
}
