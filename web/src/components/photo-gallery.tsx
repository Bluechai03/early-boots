"use client";

import Image from "next/image";
import { useState } from "react";
import type { Photo } from "@/lib/strapi";
import { Dialog } from "./dialog";
import styles from "./photo-gallery.module.css";
import { Picture } from "./picture";

/** The photos of a hike. A tap opens one larger. */
export function PhotoGallery({ photos }: { photos: Photo[] }) {
  const [open, setOpen] = useState<Photo | null>(null);
  return (
    <section className={styles.gallery}>
      <div className="wrap">
        <h2>Photos</h2>
        <ul>
          {photos.map((photo) => (
            <li key={photo.id}>
              <button type="button" aria-haspopup="dialog" onClick={() => setOpen(photo)}>
                <span className={styles.photo}>
                  <Picture image={photo.image} sizes="(min-width: 900px) 25vw, 270px" alt="" />
                </span>
                <span>{photo.caption}</span>
              </button>
            </li>
          ))}
        </ul>
        <Dialog open={open !== null} onClose={() => setOpen(null)} label="Photo" wide>
          {open && (
            <>
              <Image
                src={open.image.url}
                width={open.image.width}
                height={open.image.height}
                alt={open.image.alternativeText ?? ""}
                sizes="(min-width: 960px) 960px, 94vw"
                className={styles.large}
                loading="eager"
              />
              <p>{open.caption}</p>
            </>
          )}
          <button type="button" className="button" autoFocus onClick={() => setOpen(null)}>
            Close
          </button>
        </Dialog>
      </div>
    </section>
  );
}
