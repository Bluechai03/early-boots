import type { ElevationPoint, Trip } from "./strapi";

/** "06:30:00.000" becomes "6:30 am", and a full hour becomes "6 am". */
export function clock(time: string) {
  const [hours, minutes] = time.split(":").map(Number);
  const past = minutes ? `:${String(minutes).padStart(2, "0")}` : "";
  return `${hours % 12 || 12}${past} ${hours < 12 ? "am" : "pm"}`;
}

const day = (options: Intl.DateTimeFormatOptions) => {
  const format = new Intl.DateTimeFormat("en-GB", { ...options, timeZone: "UTC" });
  return (date: string) => format.format(new Date(date));
};

/** "2027-01-02" becomes "Saturday 2 January". */
export const longDate = day({ weekday: "long", day: "numeric", month: "long" });

const number = new Intl.NumberFormat("en", { maximumFractionDigits: 1 });
export const kilometres = (km: number) => `${number.format(km)} km`;
export const metres = (height: number) => `${number.format(Math.round(height))} m`;

export function routeFacts(elevation: ElevationPoint[]) {
  return {
    km: Math.max(...elevation.map(({ km }) => km)),
    highest: Math.max(...elevation.map(({ metres }) => metres)),
    lowest: Math.min(...elevation.map(({ metres }) => metres)),
  };
}

/** The date to show first: the soonest one with space, or the soonest one if all are full. */
export const nextDate = ({ departures }: Trip) => departures.find(({ isFull }) => !isFull) ?? departures.at(0);

export const place = ({ area, emirate }: Trip) => (area ? `${area}, ${emirate}` : emirate);
