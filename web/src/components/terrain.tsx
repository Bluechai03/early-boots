import Image from "next/image";
import type { StrapiImage } from "@/lib/strapi";
import styles from "./terrain.module.css";

/** A map picture tinted by the colour of the band behind it. The band needs the "terrain" class. */
export function Terrain({ image }: { image?: StrapiImage }) {
  return image && <Image className={styles.terrain} src={image.url} alt="" fill sizes="100vw" />;
}
