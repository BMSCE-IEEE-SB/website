import type { Viewport } from "next";

// Phone browser chrome matches the page, and env(safe-area-inset-*) works on notched phones.
export const viewport: Viewport = {
  themeColor: "#1a0209",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function IeeeWeekLayout({ children }: { children: React.ReactNode }) {
  return children;
}
