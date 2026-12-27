import styles from "./facts.module.css";

export type Fact = { value: string; label: string };

/** A band with a few short facts under the first photo of a page. */
export function Facts({ facts }: { facts: Fact[] }) {
  return (
    <section className={styles.facts} aria-label="In short">
      <ul className="wrap">
        {facts.map(({ value, label }) => (
          <li key={label}>
            <strong>{value}</strong> {label}
          </li>
        ))}
      </ul>
    </section>
  );
}
