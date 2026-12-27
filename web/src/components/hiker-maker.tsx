"use client";

import { keep, useKept } from "@/lib/kept";
import { CHOICES, type OutfitPart } from "@/lib/outfits";
import styles from "./hiker-maker.module.css";
import { Person } from "./person";

const PARTS: Record<OutfitPart, string> = { hat: "Hat", shirt: "Shirt", bag: "Bag", skin: "Skin" };

/** Changes the visitor's own hiker, who walks with the group on the map. */
export function HikerMaker() {
  const { outfit } = useKept();
  return (
    <section className={styles.maker}>
      <div className="wrap">
        <h2>Make your hiker</h2>
        <Person outfit={outfit} className={styles.person} />
        <div className={styles.parts}>
          {(Object.keys(PARTS) as OutfitPart[]).map((part) => (
            <div key={part} role="group" aria-label={PARTS[part]}>
              <p>{PARTS[part]}</p>
              {Object.entries(CHOICES[part]).map(([colour, name]) => (
                <button
                  key={colour}
                  type="button"
                  aria-label={name}
                  aria-pressed={outfit[part] === colour}
                  style={{ background: colour }}
                  onClick={() => keep({ outfit: { ...outfit, [part]: colour } })}
                />
              ))}
            </div>
          ))}
          <button type="button" className="button" onClick={() => scrollTo({ top: 0 })}>
            See it on the map
          </button>
        </div>
      </div>
    </section>
  );
}
