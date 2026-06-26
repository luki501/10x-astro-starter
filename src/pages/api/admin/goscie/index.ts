export const prerender = false;

import type { APIRoute } from "astro";
import { z } from "zod";
import { searchGuests, createGuest } from "@/lib/services/guests";

const CreateGuestSchema = z.object({
  first_name: z.string().min(1, "Imię jest wymagane"),
  last_name: z.string().min(1, "Nazwisko jest wymagane"),
  phone: z.string().optional(),
  email: z.email().optional().or(z.literal("")),
  note: z.string().optional(),
});

export const GET: APIRoute = async ({ url }) => {
  const query = url.searchParams.get("q") ?? "";
  const guests = await searchGuests(query);
  return Response.json(guests);
};

export const POST: APIRoute = async ({ request }) => {
  const body: unknown = await request.json().catch(() => null);
  const parsed = CreateGuestSchema.safeParse(body);

  if (!parsed.success) {
    return Response.json({ error: parsed.error.issues }, { status: 400 });
  }

  try {
    const guest = await createGuest({
      ...parsed.data,
      email: parsed.data.email?.length ? parsed.data.email : undefined,
    });
    return Response.json(guest, { status: 201 });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Błąd serwera";
    return Response.json({ error: message }, { status: 422 });
  }
};
