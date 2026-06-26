export const prerender = false;

import type { APIRoute } from "astro";
import { deletePrice } from "@/lib/services/seasons";

export const DELETE: APIRoute = async ({ params }) => {
  const { id } = params;
  if (!id) return Response.json({ error: "Brak ID" }, { status: 400 });
  try {
    await deletePrice(id);
    return new Response(null, { status: 204 });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Błąd serwera";
    return Response.json({ error: message }, { status: 422 });
  }
};
