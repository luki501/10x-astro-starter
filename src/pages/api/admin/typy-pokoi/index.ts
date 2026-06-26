export const prerender = false;

import type { APIRoute } from "astro";
import { z } from "zod";
import { getRoomTypes, createRoomType } from "@/lib/services/rooms";

const CreateRoomTypeSchema = z.object({
  name: z.string().min(1, "Nazwa jest wymagana"),
  slug: z
    .string()
    .min(1, "Slug jest wymagany")
    .regex(/^[a-z0-9-]+$/, "Slug może zawierać tylko małe litery, cyfry i myślniki"),
  description: z.string().optional(),
  max_guests: z.coerce.number().int().min(1).max(20),
  amenities: z.array(z.string()).optional().default([]),
});

export const GET: APIRoute = async () => {
  const types = await getRoomTypes();
  return Response.json(types);
};

export const POST: APIRoute = async ({ request }) => {
  const body: unknown = await request.json().catch(() => null);
  const parsed = CreateRoomTypeSchema.safeParse(body);

  if (!parsed.success) {
    return Response.json({ error: parsed.error.issues }, { status: 400 });
  }

  try {
    const roomType = await createRoomType(parsed.data);
    return Response.json(roomType, { status: 201 });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Błąd serwera";
    return Response.json({ error: message }, { status: 422 });
  }
};
