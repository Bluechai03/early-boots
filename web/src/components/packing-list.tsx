"use client";

import { keep, useKept } from "@/lib/kept";
import type { Item } from "@/lib/strapi";
import styles from "./packing-list.module.css";
import { PixelPicture } from "./pixel-picture";

/** What to bring, with a tick for each thing that is already in the bag. */
export function PackingList({ items }: { items: Item[] }) {
  const { packed } = useKept();
  const done = items.filter(({ name }) => packed.includes(name)).length;
  const toggle = (name: string) =>
    keep({ packed: packed.includes(name) ? packed.filter((other) => other !== name) : [...packed, name] });

  return (
    <section className={styles.packing}>
      <div className="wrap">
        <h2>What to bring</h2>
        <p role="status">{done === items.length ? "All packed" : `${done} of ${items.length} packed`}</p>
        <ul>
          {items.map(({ id, picture, name, note }) => (
            <li key={id}>
              <button type="button" className="button" aria-pressed={packed.includes(name)} onClick={() => toggle(name)}>
                <PixelPicture name={picture} />
                <span>
                  <b>{name}</b>
                  {note}
                </span>
              </button>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
