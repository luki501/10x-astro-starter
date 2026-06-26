export const prerender = false;

import type { APIRoute } from "astro";
import { z } from "zod";
import { getRoomTypeById, updateRoomType, deleteRoomType } from "@/lib/services/rooms";

const UpdateRoomTypeSchema = z.object({
  name: z.string().min(1).optional(),
  slug: z
    .string()
    .regex(/^[a-z0-9-]+$/)
    .optional(),
  description: z.string().optional(),
  max_guests: z.coerce.number().int().min(1).max(20).optional(),
  amenities: z.array(z.string()).optional(),
});

export const GET: APIRoute = async ({ params }) => {
  const { id } = params;
  if (!id) return Response.json({ error: "Brak ID" }, { status: 400 });
  const roomType = await getRoomTypeById(id);
  if (!roomType) return Response.json({ error: "Nie znaleziono" }, { status: 404 });
  return Response.json(roomType);
};

export const PUT: APIRoute = async ({ params, request }) => {
  const { id } = params;
  if (!id) return Response.json({ error: "Brak ID" }, { status: 400 });
  const body: unknown = await request.json().catch(() => null);
  const parsed = UpdateRoomTypeSchema.safeParse(body);

  if (!parsed.success) {
    return Response.json({ error: parsed.error.issues }, { status: 400 });
  }

  try {
    const updated = await updateRoomType(id, parsed.data);
    return Response.json(updated);
  } catch (err) {
    const message = err instanceof Error ? err.message : "Błąd serwera";
    return Response.json({ error: message }, { status: 422 });
  }
};

export const DELETE: APIRoute = async ({ params }) => {
  const { id } = params;
  if (!id) return Response.json({ error: "Brak ID" }, { status: 400 });
  try {
    await deleteRoomType(id);
    return new Response(null, { status: 204 });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Błąd serwera";
    return Response.json({ error: message }, { status: 422 });
  }
};
