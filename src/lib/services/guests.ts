/* eslint-disable @typescript-eslint/no-base-to-string */
import { readCollection, writeCollection } from "@/lib/xml-store";
import type { Guest, CreateGuestDTO, UpdateGuestDTO } from "@/types";

const G = { file: "guests.xml", root: "guests", item: "guest" };

function normalizeGuest(raw: Record<string, unknown>): Guest {
  return {
    id: String(raw.id ?? ""),
    first_name: String(raw.first_name ?? ""),
    last_name: String(raw.last_name ?? ""),
    phone: raw.phone ? String(raw.phone) : null,
    email: raw.email ? String(raw.email) : null,
    note: raw.note ? String(raw.note) : null,
    created_at: String(raw.created_at ?? ""),
    updated_at: String(raw.updated_at ?? ""),
  };
}

function serializeGuest(g: Guest): Record<string, unknown> {
  return {
    id: g.id,
    first_name: g.first_name,
    last_name: g.last_name,
    phone: g.phone ?? "",
    email: g.email ?? "",
    note: g.note ?? "",
    created_at: g.created_at,
    updated_at: g.updated_at,
  };
}

async function getAllGuests(): Promise<Guest[]> {
  const raw = await readCollection(G.file, G.root, G.item);
  return raw.map(normalizeGuest);
}

export async function searchGuests(query: string): Promise<Guest[]> {
  const guests = await getAllGuests();
  if (!query.trim()) return guests.slice(0, 20);

  const q = query.toLowerCase();
  return guests.filter(
    (g) =>
      g.first_name.toLowerCase().includes(q) ||
      g.last_name.toLowerCase().includes(q) ||
      (g.phone ?? "").includes(q) ||
      (g.email ?? "").toLowerCase().includes(q),
  );
}

export async function getGuestById(id: string): Promise<Guest | null> {
  const guests = await getAllGuests();
  return guests.find((g) => g.id === id) ?? null;
}

export async function createGuest(dto: CreateGuestDTO): Promise<Guest> {
  const guests = await getAllGuests();
  const now = new Date().toISOString();
  const newGuest: Guest = {
    id: crypto.randomUUID(),
    first_name: dto.first_name,
    last_name: dto.last_name,
    phone: dto.phone ?? null,
    email: dto.email ?? null,
    note: dto.note ?? null,
    created_at: now,
    updated_at: now,
  };
  guests.push(newGuest);
  await writeCollection(G.file, G.root, G.item, guests.map(serializeGuest));
  return newGuest;
}

export async function updateGuest(id: string, dto: UpdateGuestDTO): Promise<Guest> {
  const guests = await getAllGuests();
  const idx = guests.findIndex((g) => g.id === id);
  if (idx === -1) throw new Error(`Gość ${id} nie istnieje`);

  const updated: Guest = {
    ...guests[idx],
    ...dto,
    phone: dto.phone !== undefined ? (dto.phone ?? null) : guests[idx].phone,
    email: dto.email !== undefined ? (dto.email ?? null) : guests[idx].email,
    note: dto.note !== undefined ? (dto.note ?? null) : guests[idx].note,
    updated_at: new Date().toISOString(),
  };
  guests[idx] = updated;
  await writeCollection(G.file, G.root, G.item, guests.map(serializeGuest));
  return updated;
}
