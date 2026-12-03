import type { Metadata } from "next";
import EventDetailsView from "@/components/ieee-week/EventDetailsView";

export const metadata: Metadata = {
  title: "Event Details | IEEE Week 2026",
  description: "Event details, registration fees, point of contact, and registration for BMSCE IEEE Week 2026.",
};

export default async function EventDetailsPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <EventDetailsView eventId={id} />;
}
