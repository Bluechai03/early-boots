import type { Metadata } from "next";
import { Aleo, Source_Sans_3 } from "next/font/google";
import Link from "next/link";
import { Suspense } from "react";
import { HikesLink } from "@/components/hikes-link";
import { Logo } from "@/components/logo";
import { PreviewBanner } from "@/components/preview-banner";
import { getHomepage } from "@/lib/strapi";
import "./globals.css";
import "./transitions.css";

const body = Source_Sans_3({ variable: "--font-body", subsets: ["latin"] });
const head = Aleo({ variable: "--font-head", subsets: ["latin"], weight: "800" });

export const metadata: Metadata = {
  title: { default: "Early Boots", template: "%s | Early Boots" },
  robots: { index: false },
};

/** Links to the hikes and the guides, for as long as the homepage has those sections. */
async function SectionLinks() {
  const { sections } = await getHomepage();
  const has = (type: string) => sections.some(({ __component }) => __component === type);
  return (
    <>
      {has("section.hikes") && <HikesLink />}
      {has("section.guides") && <Link href="/#guides">Guides</Link>}
    </>
  );
}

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
              <Link href="/">
                <Logo />
              </Link>
              <nav aria-label="Main">
                <Suspense>
                  <SectionLinks />
                </Suspense>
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
