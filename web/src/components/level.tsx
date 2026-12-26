import type { Trip } from "@/lib/strapi";
import styles from "./level.module.css";

const MARKS = { Easy: 1, Moderate: 2, Hard: 3 };

/** The level as painted trail marks: one for easy, three for hard. */
export function Level({ level }: { level: Trip["level"] }) {
  return (
    <span className={styles.level}>
      <span className={styles.marks} aria-hidden="true">
        {[1, 2, 3].map((mark) => (
          <span key={mark} data-on={mark <= MARKS[level]} />
        ))}
      </span>
      {level}
    </span>
  );
}
