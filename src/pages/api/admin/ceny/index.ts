export const prerender = false;

import type { APIRoute } from "astro";
import { z } from "zod";
import { getPrices, upsertPrice } from "@/lib/services/seasons";

const UpsertPriceSchema = z.object({
  room_type_id: z.uuid(),
  season_id: z.uuid(),
  guest_count: z.coerce.number().int().min(1).max(20),
  price_per_night: z.coerce.number().min(0),
});

export const GET: APIRoute = async ({ url }) => {
  const roomTypeId = url.searchParams.get("room_type_id") ?? undefined;
  const seasonId = url.searchParams.get("season_id") ?? undefined;
  const prices = await getPrices({ roomTypeId, seasonId });
  return Response.json(prices);
};

export const POST: APIRoute = async ({ request }) => {
  const body: unknown = await request.json().catch(() => null);
  const parsed = UpsertPriceSchema.safeParse(body);

  if (!parsed.success) {
    return Response.json({ error: parsed.error.issues }, { status: 400 });
  }

  try {
    const price = await upsertPrice(parsed.data);
    return Response.json(price, { status: 201 });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Błąd serwera";
    return Response.json({ error: message }, { status: 422 });
  }
};
