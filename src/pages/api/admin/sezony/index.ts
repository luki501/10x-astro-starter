export const prerender = false;

import type { APIRoute } from "astro";
import { z } from "zod";
import { getSeasons, createSeason } from "@/lib/services/seasons";

const CreateSeasonSchema = z.object({
  name: z.string().min(1, "Nazwa sezonu jest wymagana"),
  start_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Format daty: RRRR-MM-DD"),
  end_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Format daty: RRRR-MM-DD"),
});

export const GET: APIRoute = async () => {
  const seasons = await getSeasons();
  return Response.json(seasons);
};

export const POST: APIRoute = async ({ request }) => {
  const body: unknown = await request.json().catch(() => null);
  const parsed = CreateSeasonSchema.safeParse(body);

  if (!parsed.success) {
    return Response.json({ error: parsed.error.issues }, { status: 400 });
  }

  try {
    const season = await createSeason(parsed.data);
    return Response.json(season, { status: 201 });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Błąd serwera";
    return Response.json({ error: message }, { status: 422 });
  }
};
