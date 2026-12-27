/** Where the sun is: how far east, north and up it points, and its height in degrees. */
export type Sun = { east: number; north: number; up: number; degrees: number };

const RADIANS = Math.PI / 180;

/** "2027-01-02" becomes 2. */
export function dayOfYear(date: string) {
  const day = new Date(date);
  return (day.getTime() - Date.UTC(day.getUTCFullYear(), 0, 1)) / 86_400_000 + 1;
}

/** The sun over a place in the UAE, a number of minutes after midnight there. Good to about a degree. */
export function sunAt(day: number, minutes: number, { latitude, longitude }: { latitude: number; longitude: number }): Sun {
  const season = (2 * Math.PI * (day - 81)) / 365;
  const clockError = 9.87 * Math.sin(2 * season) - 7.53 * Math.cos(season) - 1.5 * Math.sin(season);
  const tilt = 23.45 * RADIANS * Math.sin((2 * Math.PI * (284 + day)) / 365);
  // UAE time is the sun's time at 60 degrees east.
  const hour = ((minutes + clockError + 4 * (longitude - 60)) / 4 - 180) * RADIANS;
  const lat = latitude * RADIANS;
  const up = Math.sin(tilt) * Math.sin(lat) + Math.cos(tilt) * Math.cos(hour) * Math.cos(lat);
  return {
    east: -Math.cos(tilt) * Math.sin(hour),
    north: Math.sin(tilt) * Math.cos(lat) - Math.cos(tilt) * Math.cos(hour) * Math.sin(lat),
    up,
    degrees: Math.asin(up) / RADIANS,
  };
}

/** The minute the top of the sun appears. */
export function sunriseAt(day: number, place: { latitude: number; longitude: number }) {
  let minutes = 270;
  while (minutes < 480 && sunAt(day, minutes, place).degrees < -0.83) minutes++;
  return minutes;
}

const SKY: [degrees: number, top: string, bottom: string][] = [
  [-16, "#150a35", "#4a1670"],
  [-7, "#22104f", "#a02486"],
  [-1, "#4a2a92", "#ff7a4a"],
  [7, "#5b82dc", "#ffc27a"],
  [18, "#5cc3fb", "#c6eeff"],
  [40, "#55c4ff", "#d8f5ff"],
];

const channels = (hex: string) => [1, 3, 5].map((at) => parseInt(hex.slice(at, at + 2), 16));
const clamp = (value: number) => Math.max(0, Math.min(1, value));

/** The colours of the sky and how clear the stars are, for a height of the sun. */
export function skyAt(degrees: number) {
  const next = Math.max(1, SKY.findIndex(([height], index) => index === SKY.length - 1 || height >= degrees));
  const [from, to] = [SKY[next - 1], SKY[next]];
  const share = clamp((degrees - from[0]) / (to[0] - from[0]));
  const mixed = (part: 1 | 2) => {
    const [a, b] = [channels(from[part]), channels(to[part])];
    return `rgb(${a.map((value, index) => Math.round(value + (b[index] - value) * share)).join(" ")})`;
  };
  return { background: `linear-gradient(${mixed(1)}, ${mixed(2)})`, stars: clamp((-degrees - 3) / 6) };
}
