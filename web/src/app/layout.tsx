import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Demo } from "@/components/demo";
import { Logo } from "@/components/logo";
import { PreviewBanner } from "@/components/preview-banner";
import { SiteLinks } from "@/components/site-links";
import { fonts } from "@/lib/fonts";
import { getHomepage } from "@/lib/strapi";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "Early Boots", template: "%s | Early Boots" },
  robots: { index: false },
};

/** The links follow the homepage: a section that an editor removes has no link. */
async function SectionLinks() {
  const { sections } = await getHomepage();
  const has = (type: string) => sections.some(({ __component }) => __component === type);
  return <SiteLinks hikes={has("section.hikes")} guides={has("section.guides")} />;
}

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={fonts} data-scroll-behavior="smooth">
      <body>
        <Suspense>
          <PreviewBanner />
        </Suspense>
        <Demo />
        <header className="site-header">
          <div className="wrap">
            <Link href="/">
              <Logo />
            </Link>
            <Suspense>
              <SectionLinks />
            </Suspense>
          </div>
        </header>
        {children}
        <footer className="site-footer">
          <div className="wrap">
            <p>
              Walking times and sunlight are close, not exact. Don’t use these maps to find your way on a hike.
            </p>
            <p>
              Routes: <a href="https://www.openstreetmap.org/copyright">© OpenStreetMap contributors</a>. Heights:
              Copernicus. <Link href="/credits">Photo and map credits</Link>
            </p>
            <p>A demo by Anna M, built with Next.js and Strapi.</p>
          </div>
        </footer>
      </body>
    </html>
  );
}
