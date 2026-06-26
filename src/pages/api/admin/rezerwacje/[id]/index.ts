export const prerender = false;

import type { APIRoute } from "astro";
import { z } from "zod";
import { getReservationById, updateReservation } from "@/lib/services/reservations";

const UpdateReservationSchema = z.object({
  check_in_date: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .optional(),
  check_out_date: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .optional(),
  guest_count: z.coerce.number().int().min(1).optional(),
  status: z.enum(["potwierdzona", "anulowana", "zakonczona"]).optional(),
  notes: z.string().optional().nullable(),
  guest: z
    .object({
      first_name: z.string().min(1).optional(),
      last_name: z.string().min(1).optional(),
      phone: z.string().optional().nullable(),
      email: z.email().optional().nullable().or(z.literal("")),
      note: z.string().optional().nullable(),
    })
    .optional(),
});

export const GET: APIRoute = async ({ params }) => {
  const { id } = params;
  if (!id) return Response.json({ error: "Brak ID" }, { status: 400 });
  const reservation = await getReservationById(id);
  if (!reservation) return Response.json({ error: "Nie znaleziono" }, { status: 404 });
  return Response.json(reservation);
};

export const PUT: APIRoute = async ({ params, request }) => {
  const { id } = params;
  if (!id) return Response.json({ error: "Brak ID" }, { status: 400 });
  const body: unknown = await request.json().catch(() => null);
  const parsed = UpdateReservationSchema.safeParse(body);

  if (!parsed.success) {
    return Response.json({ error: parsed.error.issues }, { status: 400 });
  }

  try {
    const updated = await updateReservation(id, parsed.data);
    return Response.json(updated);
  } catch (err) {
    const message = err instanceof Error ? err.message : "Błąd serwera";
    const resStatus = message.includes("zajęty") ? 409 : 422;
    return Response.json({ error: message }, { status: resStatus });
  }
};
