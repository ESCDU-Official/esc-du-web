import { Fraunces, Inter } from "next/font/google";

// The same two typefaces as the public site.
const fraunces = Fraunces({ variable: "--font-fraunces", subsets: ["latin"], axes: ["opsz", "SOFT"] });
const inter = Inter({ variable: "--font-inter", subsets: ["latin"] });

export const fontVariables = `${fraunces.variable} ${inter.variable}`;
