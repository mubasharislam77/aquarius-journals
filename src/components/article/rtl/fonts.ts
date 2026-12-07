import localFont from "next/font/local";

export const nastaliq = localFont({
  src: "../../../lib/export/fonts/NotoNastaliqUrdu-arabic.woff2",
  weight: "400 700",
  display: "swap",
  preload: false,
  adjustFontFallback: false,
  variable: "--font-nastaliq",
  declarations: [{ prop: "unicode-range", value: "U+0600-06FF, U+0750-077F, U+0870-08FF, U+200C-200E, U+204F, U+2E41, U+FB50-FDFF, U+FE70-FEFC" }],
});

export const naskh = localFont({
  src: "../../../lib/export/fonts/NotoNaskhArabic-arabic.woff2",
  weight: "400 700",
  display: "swap",
  preload: false,
  adjustFontFallback: false,
  variable: "--font-naskh",
  declarations: [{ prop: "unicode-range", value: "U+0600-06FF, U+0750-077F, U+0870-08FF, U+200C-200E, U+204F, U+2E41, U+FB50-FDFF, U+FE70-FEFC" }],
});
