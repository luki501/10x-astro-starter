export const prerender = false;

import type { APIRoute } from "astro";
import { z } from "zod";
import { getGuestById, updateGuest } from "@/lib/services/guests";

const UpdateGuestSchema = z.object({
  first_name: z.string().min(1).optional(),
  last_name: z.string().min(1).optional(),
  phone: z.string().optional().nullable(),
  email: z.email().optional().nullable().or(z.literal("")),
  note: z.string().optional().nullable(),
});

export const GET: APIRoute = async ({ params }) => {
  const { id } = params;
  if (!id) return Response.json({ error: "Brak ID" }, { status: 400 });
  const guest = await getGuestById(id);
  if (!guest) return Response.json({ error: "Nie znaleziono" }, { status: 404 });
  return Response.json(guest);
};

export const PUT: APIRoute = async ({ params, request }) => {
  const { id } = params;
  if (!id) return Response.json({ error: "Brak ID" }, { status: 400 });
  const body: unknown = await request.json().catch(() => null);
  const parsed = UpdateGuestSchema.safeParse(body);

  if (!parsed.success) {
    return Response.json({ error: parsed.error.issues }, { status: 400 });
  }

  try {
    const updated = await updateGuest(id, {
      ...parsed.data,
      email: parsed.data.email?.length ? parsed.data.email : undefined,
    });
    return Response.json(updated);
  } catch (err) {
    const message = err instanceof Error ? err.message : "Błąd serwera";
    return Response.json({ error: message }, { status: 422 });
  }
};
