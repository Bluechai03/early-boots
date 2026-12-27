"use client";

import { useEffect, useRef } from "react";
import styles from "./dialog.module.css";

type Props = { open: boolean; onClose: () => void; labelledBy?: string; label?: string; wide?: boolean; children: React.ReactNode };

/** A message on top of the page. The browser keeps the focus inside, and returns it when the message closes. */
export function Dialog({ open, onClose, labelledBy, label, wide = false, children }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const element = dialog.current!;
    if (open && !element.open) element.showModal();
    // Also closes when someone goes to another page, because Next.js keeps the old page hidden.
    return () => element.close();
  }, [open]);

  return (
    <dialog
      ref={dialog}
      className={styles.dialog}
      data-wide={wide}
      aria-labelledby={labelledBy}
      aria-label={label}
      onClose={onClose}
      onClick={(event) => event.target === event.currentTarget && onClose()}
    >
      <div className={styles.content}>{children}</div>
    </dialog>
  );
}
