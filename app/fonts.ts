import {
  Caveat,
  Cormorant_Garamond,
  Courier_Prime,
  Playfair_Display,
  Quicksand,
  Fraunces,
  Homemade_Apple,
  Indie_Flower,
  Kalam,
  Patrick_Hand,
  Special_Elite,
} from "next/font/google";

// next/font self-hosts these at build time: no request to Google at runtime,
// which keeps the CSP strict and leaks nothing about who opens the diary.

export const fraunces = Fraunces({
  subsets: ["latin"],
  style: ["normal", "italic"],
  variable: "--font-fraunces",
  display: "swap",
});
export const caveat = Caveat({ subsets: ["latin"], variable: "--font-caveat", display: "swap" });
export const homemadeApple = Homemade_Apple({
  subsets: ["latin"],
  weight: "400",
  variable: "--font-homemade-apple",
  display: "swap",
  preload: false,
});
export const patrickHand = Patrick_Hand({
  subsets: ["latin"],
  weight: "400",
  variable: "--font-patrick-hand",
  display: "swap",
  preload: false,
});
export const indieFlower = Indie_Flower({
  subsets: ["latin"],
  weight: "400",
  variable: "--font-indie-flower",
  display: "swap",
  preload: false,
});
export const kalam = Kalam({
  subsets: ["latin"],
  weight: ["400", "700"],
  variable: "--font-kalam",
  display: "swap",
  preload: false,
});
export const specialElite = Special_Elite({
  subsets: ["latin"],
  weight: "400",
  variable: "--font-special-elite",
  display: "swap",
  preload: false,
});

export const cormorant = Cormorant_Garamond({
  subsets: ["latin"],
  weight: ["400", "600"],
  style: ["normal", "italic"],
  variable: "--font-cormorant",
  display: "swap",
  preload: false,
});
export const playfair = Playfair_Display({
  subsets: ["latin"],
  style: ["normal", "italic"],
  variable: "--font-playfair",
  display: "swap",
  preload: false,
});
export const courierPrime = Courier_Prime({
  subsets: ["latin"],
  weight: ["400", "700"],
  variable: "--font-courier-prime",
  display: "swap",
  preload: false,
});
export const quicksand = Quicksand({
  subsets: ["latin"],
  variable: "--font-quicksand",
  display: "swap",
  preload: false,
});

export const fontVariables = [
  fraunces,
  caveat,
  homemadeApple,
  patrickHand,
  indieFlower,
  kalam,
  specialElite,
  cormorant,
  playfair,
  courierPrime,
  quicksand,
]
  .map((f) => f.variable)
  .join(" ");
