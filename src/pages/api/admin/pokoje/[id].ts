export const prerender = false;

import type { APIRoute } from "astro";
import { z } from "zod";
import { getRoomWithType, updateRoom, deleteRoom } from "@/lib/services/rooms";

const UpdateRoomSchema = z.object({
  room_type_id: z.uuid().optional(),
  number: z.string().min(1).optional(),
  name: z.string().optional().nullable(),
  floor: z.coerce.number().int().optional().nullable(),
  is_active: z.boolean().optional(),
  notes: z.string().optional().nullable(),
});

export const GET: APIRoute = async ({ params }) => {
  const { id } = params;
  if (!id) return Response.json({ error: "Brak ID" }, { status: 400 });
  const room = await getRoomWithType(id);
  if (!room) return Response.json({ error: "Nie znaleziono" }, { status: 404 });
  return Response.json(room);
};

export const PUT: APIRoute = async ({ params, request }) => {
  const { id } = params;
  if (!id) return Response.json({ error: "Brak ID" }, { status: 400 });
  const body: unknown = await request.json().catch(() => null);
  const parsed = UpdateRoomSchema.safeParse(body);

  if (!parsed.success) {
    return Response.json({ error: parsed.error.issues }, { status: 400 });
  }

  try {
    const updated = await updateRoom(id, parsed.data);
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
    await deleteRoom(id);
    return new Response(null, { status: 204 });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Błąd serwera";
    return Response.json({ error: message }, { status: 422 });
  }
};
