interface WebsiteListingEvent {
  eventType: string;
  listing: {
    id: number;
    titleType: string;
    project: { name: string };
  } | null;
}

export interface TopPropertyInsight {
  listingId: number;
  name: string;
  projectName: string;
  views: number;
  waClicks: number;
}

export function buildTopProperties(
  events: WebsiteListingEvent[],
  limit = 10
): TopPropertyInsight[] {
  const properties = new Map<number, TopPropertyInsight>();

  for (const event of events) {
    if (!event.listing) continue;

    const property = properties.get(event.listing.id) || {
      listingId: event.listing.id,
      name: event.listing.titleType,
      projectName: event.listing.project.name,
      views: 0,
      waClicks: 0,
    };

    if (event.eventType === 'LISTING_VIEW') property.views += 1;
    if (event.eventType === 'WHATSAPP_CLICK') property.waClicks += 1;
    properties.set(event.listing.id, property);
  }

  return Array.from(properties.values())
    .sort(
      (a, b) =>
        b.views - a.views ||
        b.waClicks - a.waClicks ||
        a.name.localeCompare(b.name)
    )
    .slice(0, limit);
}
