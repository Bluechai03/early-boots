"use client";

import { useState, useSyncExternalStore } from "react";
import { Dialog } from "./dialog";
import styles from "./demo.module.css";

const SEEN = "early-boots-demo-seen";
const never = () => () => {};

function wasSeen() {
  try {
    return localStorage.getItem(SEEN) !== null;
  } catch {
    return false;
  }
}

/** Says that this is a demo: once on the first visit, and in a strip that stays at the top of every page. */
export function Demo() {
  // The server can't know about earlier visits, so it leaves the message closed.
  const seen = useSyncExternalStore(never, wasSeen, () => true);
  const [open, setOpen] = useState<boolean | null>(null);

  const close = () => {
    setOpen(false);
    try {
      localStorage.setItem(SEEN, "yes");
    } catch {
      // Without storage, the message shows again next time.
    }
  };

  return (
    <aside aria-label="Demo site">
      <button type="button" className={styles.strip} aria-haspopup="dialog" onClick={() => setOpen(true)}>
        <b>Demo site.</b> <span>See what’s real and what’s made up</span>
      </button>
      <Dialog open={open ?? !seen} onClose={close} labelledBy="demo-title">
        <h2 id="demo-title">This is a demo site</h2>
        <p>Early Boots is a made-up hiking company, so you can’t book a hike here.</p>
        <dl className={styles.facts}>
          <dt>Made up</dt>
          <dd>The company, guides, groups, dates and prices.</dd>
          <dt>Real</dt>
          <dd>The places, routes and heights.</dd>
        </dl>
        <button type="button" className="button main" autoFocus onClick={close}>
          See the hikes
        </button>
      </Dialog>
    </aside>
  );
}
