import type { Metadata } from "next";
import RegisterWeekView from "@/components/ieee-week/RegisterWeekView";

export const metadata: Metadata = {
  title: "Register — IEEE Week 2026 | BMSCE IEEE",
  description:
    "Browse all BMSCE IEEE Week 2026 events, view entry fees and team sizes, and claim your official pass.",
};

export default function RegisterWeekPage() {
  return <RegisterWeekView />;
}
