import { Aleo, Source_Sans_3 } from "next/font/google";

const body = Source_Sans_3({ variable: "--font-body", subsets: ["latin"] });
const head = Aleo({ variable: "--font-head", subsets: ["latin"], weight: "800" });

export const fonts = `${body.variable} ${head.variable}`;
