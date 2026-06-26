export const prerender = false;

import type { APIRoute } from "astro";
import { z } from "zod";
import { getRoomsWithTypes, createRoom } from "@/lib/services/rooms";

const CreateRoomSchema = z.object({
  room_type_id: z.uuid("Nieprawidłowy ID typu pokoju"),
  number: z.string().min(1, "Numer pokoju jest wymagany"),
  name: z.string().optional(),
  floor: z.coerce.number().int().optional(),
  is_active: z.boolean().optional().default(true),
  notes: z.string().optional(),
});

export const GET: APIRoute = async () => {
  const rooms = await getRoomsWithTypes();
  return Response.json(rooms);
};

export const POST: APIRoute = async ({ request }) => {
  const body: unknown = await request.json().catch(() => null);
  const parsed = CreateRoomSchema.safeParse(body);

  if (!parsed.success) {
    return Response.json({ error: parsed.error.issues }, { status: 400 });
  }

  try {
    const room = await createRoom(parsed.data);
    return Response.json(room, { status: 201 });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Błąd serwera";
    return Response.json({ error: message }, { status: 422 });
  }
};
