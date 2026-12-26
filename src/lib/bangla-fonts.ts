import { Noto_Sans_Bengali, Noto_Serif_Bengali } from "next/font/google";

// For pages that can carry Bangla text. The files download only when a page shows some.
const serif = Noto_Serif_Bengali({ variable: "--font-bangla-serif", subsets: ["bengali"], preload: false });
const sans = Noto_Sans_Bengali({ variable: "--font-bangla-sans", subsets: ["bengali"], preload: false });

export const banglaFonts = `${serif.variable} ${sans.variable}`;
