"use client";

import Link from "next/link";
import { memo, useId, useState } from "react";
import { clock, dirhams, hoursLong, kilometres, listed, longDate, metres, minutesOf, place, placesLeft, shortDate } from "@/lib/format";
import { guideOutfit, type Outfit } from "@/lib/outfits";
import { routeFacts, steepestKilometre } from "@/lib/route";
import type { Departure, Trip } from "@/lib/strapi";
import styles from "./booking-panel.module.css";
import { Dialog } from "./dialog";
import { GuideFace } from "./guide-face";
import { Person } from "./person";

type Props = {
  trip: Trip;
  departure: Departure | undefined;
  onDeparture: (id: number) => void;
  /** How many places the visitor wants. */
  places: number;
  onPlaces: (places: number) => void;
  /** The guide, then the visitor's places, then everyone else. */
  outfits: Outfit[];
  guideIndexes: number[];
  another: { slug: string; label: string } | null;
};

/** The facts of a hike, who is going, the price and the Book button. It stays the same while the group walks. */
export const BookingPanel = memo(function BookingPanel({ trip, departure, onDeparture, places, onPlaces, outfits, guideIndexes, another }: Props) {
  const start = clock(minutesOf(trip.startTime));
  const facts: [string, string][] = [["Level", trip.level]];
  if (trip.steps) facts.push(["Distance", kilometres(routeFacts(trip.steps).km)]);
  facts.push(["Time", hoursLong(trip.hours)]);
  if (trip.steps) {
    facts.push(["Highest point", metres(routeFacts(trip.steps).highest)]);
    facts.push(["Steepest kilometre", `${metres(Math.round(steepestKilometre(trip.steps).metres / 10) * 10)} up`]);
  }
  return (
    <div className={styles.panel}>
      <h1>{trip.title}</h1>
      <p className={styles.when}>
        {departure && (
          <>
            {longDate(departure.date)}, {start}
            <br />
          </>
        )}
        {place(trip)}
      </p>
      <dl className={styles.facts}>
        {facts.map(([name, value]) => (
          <div key={name}>
            <dt>{name}</dt>
            <dd>{value}</dd>
          </div>
        ))}
        {trip.guides.length > 0 && (
          <div className={styles.wide}>
            <dt>{trip.guides.length === 1 ? "Guide" : "Guides"}</dt>
            <dd>
              <span className={styles.faces}>
                {trip.guides.map((guide, index) => (
                  <GuideFace key={guide.documentId} guide={guide} outfit={guideOutfit(guideIndexes[index])} />
                ))}
              </span>
              {listed(trip.guides.map(({ name }) => name))}
            </dd>
          </div>
        )}
        <div className={styles.wide}>
          <dt>Meeting point</dt>
          <dd>{trip.meetingPoint}</dd>
        </div>
      </dl>
      <p>{trip.summary}</p>

      {trip.departures.length > 1 && (
        <div className={styles.dates} role="group" aria-label="Dates">
          {trip.departures.map(({ id, date, left }) => (
            <button key={id} type="button" className="button" aria-pressed={id === departure?.id} onClick={() => onDeparture(id)}>
              {shortDate(date)}
              {left === 0 && ", full"}
            </button>
          ))}
        </div>
      )}

      {departure ? (
        <Group departure={departure} price={trip.priceAed} places={places} outfits={outfits} />
      ) : (
        <p className={styles.none}>There are no dates yet. We add new ones every month.</p>
      )}

      <div className={styles.lists}>
        <List title="Included" lines={trip.included} />
        <List title="Not included" lines={trip.notIncluded} not />
      </div>

      {departure && departure.left > 0 ? (
        <Book trip={trip} departure={departure} start={start} places={places} onPlaces={onPlaces} />
      ) : (
        <div className={`${styles.book} ${styles.instead}`}>
          {another && <p>Another hike with places left</p>}
          <Link href={another ? `/hikes/${another.slug}` : "/#hikes"} className="button main">
            {another ? another.label : "See all hikes"}
          </Link>
        </div>
      )}
    </div>
  );
});

type GroupProps = { departure: Departure; price: number; places: number; outfits: Outfit[] };

/** The guide and the group as small people, with the places that are still empty. */
function Group({ departure: { going, left }, price, places, outfits }: GroupProps) {
  const [guide, ...rest] = outfits;
  const [mine, others] = [rest.slice(0, places), rest.slice(places)];
  return (
    <div className={styles.group}>
      <div className={styles.row} aria-hidden="true">
        {[guide, ...others].map((outfit, index) => (
          <Person key={index} outfit={outfit} />
        ))}
        {mine.map((outfit, index) => (
          <Person key={index} outfit={outfit} className={styles.mine} />
        ))}
        {Array.from({ length: left - places }, (_, index) => (
          <i key={index} />
        ))}
      </div>
      <p>
        {going} going, {left > 0 ? placesLeft(left) : <b className="full">full</b>}
        {left === 0 && (
          <>
            <br />
            {dirhams(price)} a person
          </>
        )}
      </p>
    </div>
  );
}

function List({ title, lines, not = false }: { title: string; lines: string[]; not?: boolean }) {
  if (lines.length === 0) return null;
  return (
    <div>
      <h2>{title}</h2>
      <ul data-not={not}>
        {lines.map((line) => (
          <li key={line}>{line}</li>
        ))}
      </ul>
    </div>
  );
}

type BookProps = Pick<Props, "trip" | "places" | "onPlaces"> & { departure: Departure; start: string };

/** Choosing places works. Booking shows what a real site would do next, because this is a demo. */
function Book({ trip, departure, start, places, onPlaces }: BookProps) {
  const [booked, setBooked] = useState(false);
  const title = useId();
  const price = dirhams(places * trip.priceAed);
  const summary = { Hike: trip.title, Date: `${longDate(departure.date)}, ${start}`, Places: places, Price: price };
  return (
    <div className={styles.book}>
      <div className={styles.places} role="group" aria-label="How many places">
        <button type="button" className="button" aria-label="One place less" disabled={places <= 1} onClick={() => onPlaces(places - 1)}>
          −
        </button>
        <b aria-live="polite">
          {places} {places === 1 ? "place" : "places"}
        </b>
        <button
          type="button"
          className="button"
          aria-label="One more place"
          disabled={places >= departure.left}
          onClick={() => onPlaces(places + 1)}
        >
          +
        </button>
      </div>
      <button type="button" className="button main" onClick={() => setBooked(true)}>
        Book for {price}
      </button>
      <Dialog open={booked} onClose={() => setBooked(false)} labelledBy={title}>
        <h2 id={title}>Nothing was booked</h2>
        <p>This is a demo site. A real one would ask for your name and phone number here.</p>
        <dl className={styles.summary}>
          {Object.entries(summary).map(([name, value]) => (
            <div key={name}>
              <dt>{name}</dt>
              <dd>{value}</dd>
            </div>
          ))}
        </dl>
        <button type="button" className="button main" autoFocus onClick={() => setBooked(false)}>
          Back to the hike
        </button>
      </Dialog>
    </div>
  );
}
