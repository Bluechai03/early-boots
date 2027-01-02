import "server-only";
import type { StaticImageData } from "next/image";
import content from "../../../cms/sample-content/content.js";
import joel from "../../../cms/sample-content/guides/joel-mercado.png";
import salma from "../../../cms/sample-content/guides/salma-rahal.png";
import dam from "../../../cms/sample-content/photos/dam.jpg";
import gorge from "../../../cms/sample-content/photos/gorge.jpg";
import hatta from "../../../cms/sample-content/photos/hatta.jpg";
import khor from "../../../cms/sample-content/photos/khor.jpg";
import palms from "../../../cms/sample-content/photos/palms.jpg";
import path from "../../../cms/sample-content/photos/path.jpg";
import peak from "../../../cms/sample-content/photos/peak.jpg";
import pools from "../../../cms/sample-content/photos/pools.jpg";
import rafisah from "../../../cms/sample-content/photos/rafisah.jpg";
import sunrise from "../../../cms/sample-content/photos/sunrise.jpg";
import terraces from "../../../cms/sample-content/photos/terraces.jpg";
import valley from "../../../cms/sample-content/photos/valley.jpg";

const images: Record<string, StaticImageData> = { dam, gorge, hatta, khor, palms, path, peak, pools, rafisah, sunrise, terraces, valley };
const details: Record<string, { caption: string; alt: string; credit: string; creditUrl: string }> = content.photos;

const drawings: Record<string, StaticImageData> = { "joel-mercado": joel, "salma-rahal": salma };

/** A picture in this repo, the way Strapi describes one. */
const picture = ({ src, width, height }: StaticImageData, alternativeText: string) => ({
  url: src,
  width,
  height,
  alternativeText,
  focalPoint: null,
});

function photo(name: string, id: number) {
  const { alt, ...words } = details[name];
  return { id, ...words, image: picture(images[name], alt) };
}

/** Strapi gives every row an id. Here, its place in the list is enough. */
const withIds = <Row extends object>(rows: Row[]) => rows.map((row, id) => ({ ...row, id }));

/** Answers like Strapi does, from the sample content in this repo. The dates always fall on the coming weekends. */
export function sampleAnswer(path: string, params: Record<string, string>): unknown {
  const today = content.todayInUae();
  const guides = content.guides.map(({ drawing, ...guide }) => ({
    ...guide,
    documentId: guide.slug,
    photo: drawing ? picture(drawings[guide.slug], drawing) : null,
  }));
  switch (path) {
    case "guides":
      return guides;
    case "homepage":
      return {
        ...content.homepage,
        choices: withIds(content.homepage.choices).map((choice) => ({ ...choice, trip: { slug: choice.trip } })),
        sections: withIds(content.homepage.sections),
      };
    case "trips": {
      const slug = params["filters[slug][$eq]"];
      return content.trips
        .filter((trip) => !slug || trip.slug === slug)
        .map(({ weeks, ...trip }) => ({
          area: null,
          ...trip,
          documentId: trip.slug,
          guides: trip.guides.map((slug) => guides.find((guide) => guide.slug === slug)!),
          photo: photo(trip.photo, 0),
          photos: trip.photos.map((name, index) => photo(name, index + 1)),
          whatToBring: withIds(trip.whatToBring),
          departures: withIds(weeks.map(({ going, ...when }) => ({ date: content.weekendDate(when, today), going }))),
        }));
    }
    default:
      throw new Error(`There is no sample content for ${path}`);
  }
}
