export const prerender = false;

import type { APIRoute } from "astro";
import { z } from "zod";
import { getReservations, createReservation, getCalendarData } from "@/lib/services/reservations";
import type { ReservationStatus } from "@/types";

const GuestSchema = z.object({
  first_name: z.string().min(1, "Imię jest wymagane"),
  last_name: z.string().min(1, "Nazwisko jest wymagane"),
  phone: z.string().optional(),
  email: z.email().optional().or(z.literal("")),
  note: z.string().optional(),
});

const CreateReservationSchema = z.object({
  room_id: z.uuid("Nieprawidłowy ID pokoju"),
  guest: GuestSchema,
  check_in_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Format daty: RRRR-MM-DD"),
  check_out_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Format daty: RRRR-MM-DD"),
  guest_count: z.coerce.number().int().min(1),
  notes: z.string().optional(),
});

export const GET: APIRoute = async ({ url }) => {
  const format = url.searchParams.get("format");
  const from = url.searchParams.get("from") ?? undefined;
  const to = url.searchParams.get("to") ?? undefined;
  const statusParam = url.searchParams.get("status");
  const status = statusParam as ReservationStatus | undefined;

  if (format === "calendar" && from && to) {
    const data = await getCalendarData(from, to);
    return Response.json(data);
  }

  const reservations = await getReservations({ dateFrom: from, dateTo: to, status: status ?? undefined });
  return Response.json(reservations);
};

export const POST: APIRoute = async ({ request }) => {
  const body: unknown = await request.json().catch(() => null);
  const parsed = CreateReservationSchema.safeParse(body);

  if (!parsed.success) {
    return Response.json({ error: parsed.error.issues }, { status: 400 });
  }

  try {
    const reservation = await createReservation({
      ...parsed.data,
      guest: {
        ...parsed.data.guest,
        email: parsed.data.guest.email?.length ? parsed.data.guest.email : undefined,
      },
    });
    return Response.json(reservation, { status: 201 });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Błąd serwera";
    const resStatus = message.includes("zajęty") ? 409 : 422;
    return Response.json({ error: message }, { status: resStatus });
  }
};
