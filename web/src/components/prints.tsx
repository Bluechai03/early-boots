import type { Photo } from "@/lib/strapi";
import { Picture } from "./picture";
import styles from "./prints.module.css";

/** Photos laid out like prints dropped on a table. A class name replaces the usual layout for three. */
export function Prints({ photos, className, sizes }: { photos: Photo[]; className?: string; sizes: string }) {
  return (
    <div className={`${styles.prints} ${className ?? styles.three}`}>
      {photos.map(({ id, image, caption }) => (
        <figure key={id}>
          <div>
            <Picture image={image} sizes={sizes} />
          </div>
          <figcaption>{caption}</figcaption>
        </figure>
      ))}
    </div>
  );
}
