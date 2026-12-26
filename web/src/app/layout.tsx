import type { Metadata } from "next";
import { Barlow, Barlow_Condensed } from "next/font/google";
import Link from "next/link";
import { Suspense } from "react";
import { HikesLink } from "@/components/hikes-link";
import { PreviewBanner } from "@/components/preview-banner";
import "./globals.css";
import "./transitions.css";

const body = Barlow({ variable: "--font-body", subsets: ["latin"], weight: ["400", "500", "600", "700"] });
const head = Barlow_Condensed({ variable: "--font-head", subsets: ["latin"], weight: "800" });

export const metadata: Metadata = {
  title: { default: "Early Boots", template: "%s | Early Boots" },
  robots: { index: false },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${body.variable} ${head.variable}`} data-scroll-behavior="smooth">
      <body>
        <div className="top">
          <Suspense>
            <PreviewBanner />
          </Suspense>
          <header className="site-header teal">
            <div className="wrap">
              <Link href="/">Early Boots</Link>
              <nav aria-label="Main">
                <Suspense fallback={<Link href="/#hikes">Hikes</Link>}>
                  <HikesLink />
                </Suspense>
                <Link href="/#guides">Guides</Link>
              </nav>
            </div>
          </header>
        </div>
        {children}
        <footer className="site-footer">
          <div className="wrap">
            <p>
              Early Boots is a made-up company. Its guides, dates and prices are made up too, so you can’t book here. The
              places are real.
            </p>
            <p>
              Maps: <a href="https://www.openstreetmap.org/copyright">© OpenStreetMap contributors</a>. Don’t use them to
              find your way on a hike.
            </p>
            <p>
              A demo by Anna M, built with Next.js and Strapi. <Link href="/credits">Photo and map credits</Link>
            </p>
          </div>
        </footer>
      </body>
    </html>
  );
}
