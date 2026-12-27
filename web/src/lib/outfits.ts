/** The colours of a block person. */
export type Outfit = { hat: string; shirt: string; bag: string; trousers: string; skin: string };

export const SKINS = ["#6f4527", "#a9683f", "#c98d5e", "#e0ac7c", "#f3cfa8"];

/** The colours people can choose for their own hiker, with the name a screen reader says. */
export const CHOICES = {
  hat: { "#ffdc2e": "yellow", "#ff3b30": "red", "#2b8cff": "blue", "#ff8ac4": "pink", "#ffffff": "white", "#3ea84a": "green" },
  shirt: { "#ff3b30": "red", "#ffdc2e": "yellow", "#7b5cff": "purple", "#00a7a0": "teal", "#ff8a3c": "orange", "#ffffff": "white" },
  bag: { "#2b8cff": "blue", "#ff8a3c": "orange", "#3ea84a": "green", "#c21f83": "dark pink", "#ffdc2e": "yellow", "#22093a": "dark purple" },
  skin: Object.fromEntries(SKINS.map((colour, index) => [colour, `Skin tone ${index + 1}`])),
} satisfies Record<string, Record<string, string>>;

export type OutfitPart = keyof typeof CHOICES;

export const FIRST_OUTFIT: Outfit = { hat: "#ffdc2e", shirt: "#ff3b30", bag: "#2b8cff", trousers: "#2c3a66", skin: SKINS[2] };

const GUIDES: Outfit[] = [
  { hat: "#ffdc2e", shirt: "#3ea84a", bag: "#ff8a2a", trousers: "#2b4fd6", skin: "#a9683f" },
  { hat: "#ff3b30", shirt: "#b7a2ff", bag: "#ffdc2e", trousers: "#22222c", skin: "#e0ac7c" },
  { hat: "#2b8cff", shirt: "#ff9fd2", bag: "#3ea84a", trousers: "#7a4a2a", skin: "#6f4527" },
];

/** What a guide wears, by their place in the list of guides. */
export const guideOutfit = (index: number) => GUIDES[Math.max(0, index) % GUIDES.length];

/** The rest of the group. Each set of three colours is worn in three ways. */
export const GROUP: Outfit[] = [
  ["#ffffff", "#00a7a0", "#ff8a3c"],
  ["#ff8a3c", "#ffdc2e", "#22093a"],
  ["#3ea84a", "#ff3b30", "#ffdc2e"],
  ["#ff8ac4", "#2b8cff", "#ffffff"],
  ["#2b8cff", "#ff8a3c", "#c21f83"],
].flatMap(([a, b, c], index) => [
  { hat: a, shirt: b, bag: c, trousers: "#2c3a66", skin: SKINS[index] },
  { hat: b, shirt: c, bag: a, trousers: "#5a4632", skin: SKINS[(index + 2) % 5] },
  { hat: c, shirt: a, bag: b, trousers: "#3b3b46", skin: SKINS[(index + 3) % 5] },
]);
