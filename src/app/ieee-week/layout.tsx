import type { Metadata, Viewport } from "next";
import { ieeeWeekFontVars } from "@/components/ieee-week/fonts";

// Link previews (WhatsApp, Instagram DMs, etc.). The image comes from opengraph-image.png in this folder.
export const metadata: Metadata = {
  metadataBase: new URL("https://week.bmsceieee.com"),
  title: "IEEE Week 2026",
  description: "BMSCE IEEE Student Branch presents IEEE Week 2026. See every event, the full schedule, and register in a minute.",
  alternates: { canonical: "/" },
  openGraph: {
    type: "website",
    url: "/",
    siteName: "BMSCE IEEE",
    title: "IEEE Week 2026 | BMSCE IEEE",
    description: "Every event, the full schedule, and registration in one place.",
  },
  twitter: {
    card: "summary_large_image",
    title: "IEEE Week 2026 | BMSCE IEEE",
    description: "Every event, the full schedule, and registration in one place.",
  },
};

// Phone browser chrome matches the page, and env(safe-area-inset-*) works on notched phones.
export const viewport: Viewport = {
  themeColor: "#1a0209",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function IeeeWeekLayout({ children }: { children: React.ReactNode }) {
  // display: contents, so the wrapper only carries the font variables and adds no box to the layout.
  return (
    <div className={ieeeWeekFontVars} style={{ display: "contents" }}>
      {children}
    </div>
  );
}
