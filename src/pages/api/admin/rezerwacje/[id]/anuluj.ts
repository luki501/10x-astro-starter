export const prerender = false;

import type { APIRoute } from "astro";
import { cancelReservation } from "@/lib/services/reservations";

export const POST: APIRoute = async ({ params }) => {
  const { id } = params;
  if (!id) return Response.json({ error: "Brak ID" }, { status: 400 });
  try {
    const reservation = await cancelReservation(id);
    return Response.json(reservation);
  } catch (err) {
    const message = err instanceof Error ? err.message : "Błąd serwera";
    return Response.json({ error: message }, { status: 422 });
  }
};
