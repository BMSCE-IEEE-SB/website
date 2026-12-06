import type { Viewport } from "next";
import { ieeeWeekFontVars } from "@/components/ieee-week/fonts";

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
