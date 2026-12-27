import type { Metadata } from "next";
import { getHomepage, getTrips, type Photo } from "@/lib/strapi";
import styles from "./page.module.css";

export const metadata: Metadata = { title: "Photo and map credits" };

export default async function Credits() {
  const [homepage, trips] = await Promise.all([getHomepage(), getTrips()]);
  const sectionPhotos = homepage.sections.flatMap((section) => {
    if (section.__component === "section.photos") return section.photos;
    return section.__component === "section.guides" && section.photo ? [section.photo] : [];
  });
  const photos = [...trips.flatMap(({ photo, photos }) => (photo ? [photo, ...photos] : photos)), ...homepage.photos, ...sectionPhotos];
  // The same photo can be used in more than one place.
  const credited = new Map(photos.filter(({ credit }) => credit).map((photo) => [photo.credit, photo]));

  return (
    <main className={`${styles.credits} wrap page`}>
      <h1>Photo and map credits</h1>
      <h2>Photos</h2>
      <ul>
        {[...credited.values()].map((photo) => (
          <li key={photo.id}>
            {photo.caption}: <Credit {...photo} />
          </li>
        ))}
      </ul>
      <p>
        Photos marked CC BY-SA 4.0 use the{" "}
        <a href="https://creativecommons.org/licenses/by-sa/4.0/">Creative Commons Attribution-ShareAlike licence</a>.
        They are resized and cropped here.
      </p>
      <h2>Maps</h2>
      <p>
        Paths, roads and water: <a href="https://www.openstreetmap.org/copyright">© OpenStreetMap contributors</a>.
      </p>
      <p>
        Heights: Copernicus GLO-30, © DLR e.V. 2010-2014 and © Airbus Defence and Space GmbH 2014-2018, provided under
        COPERNICUS by the European Union and ESA; all rights reserved.
      </p>
    </main>
  );
}

function Credit({ credit, creditUrl }: Photo) {
  return creditUrl?.startsWith("https://") ? <a href={creditUrl}>{credit}</a> : credit;
}
