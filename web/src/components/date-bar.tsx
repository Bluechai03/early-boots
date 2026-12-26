"use client";

import { useEffect, useState } from "react";
import styles from "./date-bar.module.css";

/** Keeps the next date and price in reach on a phone, until the list of dates is on screen. */
export function DateBar({ date, price, datesId }: { date: string; price: string; datesId: string }) {
  const [hidden, setHidden] = useState(false);
  useEffect(() => {
    const observer = new IntersectionObserver(([{ isIntersecting, boundingClientRect }]) =>
      setHidden(isIntersecting || boundingClientRect.top < 0),
    );
    observer.observe(document.getElementById(datesId)!);
    return () => observer.disconnect();
  }, [datesId]);

  return (
    <div className={styles.bar} data-hidden={hidden}>
      <p>
        {date}
        <br />
        {price}
      </p>
      <a href={`#${datesId}`} className="button">
        See dates
      </a>
    </div>
  );
}
