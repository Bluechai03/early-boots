import type { Photo } from "@/lib/strapi";
import { Picture } from "./picture";
import styles from "./photo-strip.module.css";

/** A row of photos from one edge of the screen to the other. On a phone it scrolls sideways. */
export function PhotoStrip({ photos }: { photos: Photo[] }) {
  return (
    <ul className={styles.strip} aria-label="Photos from the hikes" tabIndex={0}>
      {photos.map(({ id, image, caption }) => (
        <li key={id}>
          <Picture image={image} sizes="(min-width: 60rem) 25vw, 70vw" />
          <p>{caption}</p>
        </li>
      ))}
    </ul>
  );
}
