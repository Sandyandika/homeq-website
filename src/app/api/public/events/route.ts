import { NextResponse } from "next/server";
import { WebsiteEventType } from "@prisma/client";
import { prisma } from "@/lib/prisma";

const ALLOWED_EVENTS = new Set<WebsiteEventType>([
  WebsiteEventType.PAGE_VIEW,
  WebsiteEventType.LISTING_VIEW,
  WebsiteEventType.WHATSAPP_CLICK,
  WebsiteEventType.SEARCH_FILTER,
]);

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const eventType = body?.eventType as WebsiteEventType;
    if (!ALLOWED_EVENTS.has(eventType)) {
      return NextResponse.json(
        { error: "Tipe event tidak valid." },
        { status: 400 }
      );
    }

    const listingId = body?.listingId ? Number(body.listingId) : null;
    await prisma.websiteEvent.create({
      data: {
        eventType,
        listingId: listingId && Number.isInteger(listingId) ? listingId : null,
        metadata: body?.metadata ?? undefined,
      },
    });

    return NextResponse.json({ ok: true }, { status: 201 });
  } catch {
    return NextResponse.json({ ok: false }, { status: 500 });
  }
}
