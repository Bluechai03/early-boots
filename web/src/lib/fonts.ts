import { Lilita_One, Rubik } from "next/font/google";

const body = Rubik({ variable: "--font-body", subsets: ["latin"], weight: ["400", "600"] });
const head = Lilita_One({ variable: "--font-head", subsets: ["latin"], weight: "400" });

export const fonts = `${body.variable} ${head.variable}`;
