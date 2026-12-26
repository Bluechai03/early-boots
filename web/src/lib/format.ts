import type { ElevationPoint } from "./strapi";

/** "06:30:00.000" becomes "6:30 am". */
export function clock(time: string) {
  const [hours, minutes] = time.split(":").map(Number);
  return `${hours % 12 || 12}:${String(minutes).padStart(2, "0")} ${hours < 12 ? "am" : "pm"}`;
}

const day = (options: Intl.DateTimeFormatOptions) => {
  const format = new Intl.DateTimeFormat("en-GB", { ...options, timeZone: "UTC" });
  return (date: string) => format.format(new Date(date));
};

/** "2027-01-02" becomes "Saturday 2 January". */
export const longDate = day({ weekday: "long", day: "numeric", month: "long" });
export const shortDate = day({ day: "numeric", month: "short" });
export const weekday = day({ weekday: "short" });

export function routeFacts(elevation: ElevationPoint[]) {
  const heights = elevation.map(({ metres }) => metres);
  const climb = heights.reduce((sum, metres, index) => sum + Math.max(0, metres - (heights[index - 1] ?? metres)), 0);
  return {
    km: Math.max(...elevation.map(({ km }) => km)),
    highest: Math.max(...heights),
    climb,
  };
}
