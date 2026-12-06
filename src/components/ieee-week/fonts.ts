import { Cinzel, Playfair_Display, Space_Grotesk } from "next/font/google";

// The IEEE Week display fonts (the original standalone page loaded them from Google Fonts; without them every
// heading fell back to Georgia). next/font keeps the real family names, so the page's stylesheet and the canvas
// wordmark, which ask for "Cinzel" etc. by name, use these files too; the --font-* variables serve the React parts.
const cinzel = Cinzel({ subsets: ["latin"], variable: "--font-cinzel", display: "swap" });
const playfair = Playfair_Display({
  subsets: ["latin"],
  style: ["normal", "italic"],
  variable: "--font-playfair",
  display: "swap",
});
const spaceGrotesk = Space_Grotesk({ subsets: ["latin"], variable: "--font-space-grotesk", display: "swap" });

/** Class names that define --font-cinzel, --font-playfair and --font-space-grotesk for everything inside. */
export const ieeeWeekFontVars = `${cinzel.variable} ${playfair.variable} ${spaceGrotesk.variable}`;
