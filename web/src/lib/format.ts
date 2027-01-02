import type { Trip } from "./strapi";

/** "06:45:00.000" becomes 405. */
export function minutesOf(time: string) {
  const [hours, minutes] = time.split(":").map(Number);
  return hours * 60 + minutes;
}

/** Minutes after midnight become "6:45 am". */
export function clock(minutes: number) {
  const hours = Math.floor(minutes / 60) % 24;
  return `${hours % 12 || 12}:${String(Math.floor(minutes % 60)).padStart(2, "0")} ${hours < 12 ? "am" : "pm"}`;
}

const day = (options: Intl.DateTimeFormatOptions) => {
  const format = new Intl.DateTimeFormat("en-GB", { ...options, timeZone: "UTC" });
  return (date: string) => format.format(new Date(date));
};

/** "2027-01-02" becomes "Saturday 2 January". */
export const longDate = day({ weekday: "long", day: "numeric", month: "long" });
/** "2027-01-02" becomes "Sat 2 Jan". */
export const shortDate = day({ weekday: "short", day: "numeric", month: "short" });

const number = new Intl.NumberFormat("en", { maximumFractionDigits: 1 });
export const kilometres = (km: number) => `${number.format(km)} km`;
export const metres = (height: number) => `${number.format(Math.round(height))} m`;
export const dirhams = (amount: number) => `AED ${number.format(amount)}`;
export const hoursLong = (hours: number) => `${number.format(hours)} ${hours === 1 ? "hour" : "hours"}`;
export const placesLeft = (left: number) => `${left} ${left === 1 ? "place" : "places"} left`;

/** The date to show first: the soonest one with places left, or the soonest one if all are full. */
export const nextDate = ({ departures }: Trip) => departures.find(({ left }) => left > 0) ?? departures.at(0);

export const place = ({ area, emirate }: Trip) => (area ? `${area}, ${emirate}` : emirate);

const list = new Intl.ListFormat("en-GB");
/** "Joel", "Joel and Salma", or "Joel, Salma and Tariq". */
export const listed = (names: string[]) => list.format(names);
