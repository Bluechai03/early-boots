"use client";

import { fonts } from "@/lib/fonts";
import "./globals.css";

/** Shown instead of any page that can't get its content. It replaces the whole layout. */
export default function GlobalError({ retry }: { retry: () => void }) {
  return (
    <html lang="en" className={fonts}>
      <body>
        <main className="wrap page">
          <title>Page not loaded | Early Boots</title>
          <h1>This page didn’t load</h1>
          <p>Something went wrong on our side.</p>
          <button type="button" className="button" onClick={() => retry()}>
            Try again
          </button>
        </main>
      </body>
    </html>
  );
}
