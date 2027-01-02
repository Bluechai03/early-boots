import type { Outfit } from "@/lib/outfits";
import type { Guide } from "@/lib/strapi";
import styles from "./guide-face.module.css";
import { Person } from "./person";
import { Picture } from "./picture";

/** A guide's photo. Without one, they are the same block person as on the map. */
export function GuideFace({ guide: { photo }, outfit }: { guide: Guide; outfit: Outfit }) {
  return (
    <span className={styles.face}>
      {photo ? <Picture image={photo} sizes="72px" /> : <Person outfit={outfit} />}
    </span>
  );
}
