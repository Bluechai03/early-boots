import type { Metadata } from "next";
import { Overpass } from "next/font/google";
import Link from "next/link";
import { Suspense } from "react";
import { PreviewBanner } from "@/components/preview-banner";
import "./globals.css";

const overpass = Overpass({ variable: "--font-body", subsets: ["latin"] });

export const metadata: Metadata = {
  title: { default: "Early Boots", template: "%s | Early Boots" },
  robots: { index: false },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={overpass.variable}>
      <body>
        <Suspense>
          <PreviewBanner />
        </Suspense>
        <header className="site-header">
          <div className="wrap">
            <Link href="/" className="wordmark">
              Early Boots
            </Link>
            <nav aria-label="Main">
              <Link href="/#hikes">Hikes</Link>
              <Link href="/#guides">Guides</Link>
            </nav>
          </div>
        </header>
        {children}
        <footer className="site-footer">
          <p className="wrap">
            Early Boots is a made-up company, and its routes are made up too, so please don’t hike from this site. It’s a
            demo by Anna M, built with Next.js and Strapi.
          </p>
        </footer>
      </body>
    </html>
  );
}
