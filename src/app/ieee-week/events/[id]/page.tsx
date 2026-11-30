import { notFound } from 'next/navigation';
import { IEEE_WEEK_EVENTS } from '@/data/ieee-week';
import EventPageClient from '@/components/ieee-week/EventPageClient';

export function generateStaticParams() {
  return IEEE_WEEK_EVENTS.map((event) => ({ id: event.id }));
}

export default async function IeeeWeekEventDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const event = IEEE_WEEK_EVENTS.find((ev) => ev.id === id);

  if (!event) {
    notFound();
  }

  return <EventPageClient event={event} />;
}
