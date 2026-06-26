/* eslint-disable @typescript-eslint/no-base-to-string */
import { readCollection, writeCollection } from "@/lib/xml-store";
import type {
  Room,
  RoomType,
  RoomWithType,
  CreateRoomDTO,
  UpdateRoomDTO,
  CreateRoomTypeDTO,
  UpdateRoomTypeDTO,
} from "@/types";

// ─── Room Types ──────────────────────────────────────────────────────────────

const RT = { file: "room-types.xml", root: "room_types", item: "room_type" };
const R = { file: "rooms.xml", root: "rooms", item: "room" };

function normalizeRoomType(raw: Record<string, unknown>): RoomType {
  return {
    id: String(raw.id ?? ""),
    name: String(raw.name ?? ""),
    slug: String(raw.slug ?? ""),
    description: raw.description ? String(raw.description) : null,
    max_guests: Number(raw.max_guests ?? 2),
    amenities: raw.amenities ? String(raw.amenities).split(",").filter(Boolean) : [],
    created_at: String(raw.created_at ?? ""),
    updated_at: String(raw.updated_at ?? ""),
  };
}

function serializeRoomType(rt: RoomType): Record<string, unknown> {
  return {
    id: rt.id,
    name: rt.name,
    slug: rt.slug,
    description: rt.description ?? "",
    max_guests: rt.max_guests,
    amenities: rt.amenities.join(","),
    created_at: rt.created_at,
    updated_at: rt.updated_at,
  };
}

export async function getRoomTypes(): Promise<RoomType[]> {
  const raw = await readCollection(RT.file, RT.root, RT.item);
  return raw.map(normalizeRoomType);
}

export async function getRoomTypeById(id: string): Promise<RoomType | null> {
  const types = await getRoomTypes();
  return types.find((t) => t.id === id) ?? null;
}

export async function createRoomType(dto: CreateRoomTypeDTO): Promise<RoomType> {
  const types = await getRoomTypes();
  if (types.some((t) => t.slug === dto.slug)) {
    throw new Error(`Typ pokoju ze slug "${dto.slug}" już istnieje`);
  }
  const now = new Date().toISOString();
  const newType: RoomType = {
    id: crypto.randomUUID(),
    name: dto.name,
    slug: dto.slug,
    description: dto.description ?? null,
    max_guests: dto.max_guests,
    amenities: dto.amenities ?? [],
    created_at: now,
    updated_at: now,
  };
  types.push(newType);
  await writeCollection(RT.file, RT.root, RT.item, types.map(serializeRoomType));
  return newType;
}

export async function updateRoomType(id: string, dto: UpdateRoomTypeDTO): Promise<RoomType> {
  const types = await getRoomTypes();
  const idx = types.findIndex((t) => t.id === id);
  if (idx === -1) throw new Error(`Typ pokoju ${id} nie istnieje`);

  const updated: RoomType = {
    ...types[idx],
    ...dto,
    description: dto.description ?? types[idx].description,
    amenities: dto.amenities ?? types[idx].amenities,
    updated_at: new Date().toISOString(),
  };
  types[idx] = updated;
  await writeCollection(RT.file, RT.root, RT.item, types.map(serializeRoomType));
  return updated;
}

export async function deleteRoomType(id: string): Promise<void> {
  const rooms = await getRooms();
  if (rooms.some((r) => r.room_type_id === id)) {
    throw new Error("Nie można usunąć typu pokoju — posiada przypisane pokoje");
  }
  const types = await getRoomTypes();
  const filtered = types.filter((t) => t.id !== id);
  await writeCollection(RT.file, RT.root, RT.item, filtered.map(serializeRoomType));
}

// ─── Rooms ───────────────────────────────────────────────────────────────────

function normalizeRoom(raw: Record<string, unknown>): Room {
  return {
    id: String(raw.id ?? ""),
    room_type_id: String(raw.room_type_id ?? ""),
    number: String(raw.number ?? ""),
    name: raw.name ? String(raw.name) : null,
    floor: raw.floor !== "" && raw.floor != null ? Number(raw.floor) : null,
    is_active: raw.is_active === true || raw.is_active === "true",
    notes: raw.notes ? String(raw.notes) : null,
    created_at: String(raw.created_at ?? ""),
    updated_at: String(raw.updated_at ?? ""),
  };
}

function serializeRoom(r: Room): Record<string, unknown> {
  return {
    id: r.id,
    room_type_id: r.room_type_id,
    number: r.number,
    name: r.name ?? "",
    floor: r.floor ?? "",
    is_active: String(r.is_active),
    notes: r.notes ?? "",
    created_at: r.created_at,
    updated_at: r.updated_at,
  };
}

export async function getRooms(filters?: { typeId?: string; isActive?: boolean }): Promise<Room[]> {
  const raw = await readCollection(R.file, R.root, R.item);
  let rooms = raw.map(normalizeRoom);

  if (filters?.typeId !== undefined) {
    rooms = rooms.filter((r) => r.room_type_id === filters.typeId);
  }
  if (filters?.isActive !== undefined) {
    rooms = rooms.filter((r) => r.is_active === filters.isActive);
  }

  return rooms;
}

export async function getRoomById(id: string): Promise<Room | null> {
  const rooms = await getRooms();
  return rooms.find((r) => r.id === id) ?? null;
}

export async function getRoomsWithTypes(filters?: { typeId?: string; isActive?: boolean }): Promise<RoomWithType[]> {
  const [rooms, types] = await Promise.all([getRooms(filters), getRoomTypes()]);
  const typeMap = new Map(types.map((t) => [t.id, t]));

  return rooms.reduce<RoomWithType[]>((acc, room) => {
    const rt = typeMap.get(room.room_type_id);
    if (rt) acc.push({ ...room, room_type: rt });
    return acc;
  }, []);
}

export async function getRoomWithType(id: string): Promise<RoomWithType | null> {
  const room = await getRoomById(id);
  if (!room) return null;
  const rt = await getRoomTypeById(room.room_type_id);
  if (!rt) return null;
  return { ...room, room_type: rt };
}

export async function createRoom(dto: CreateRoomDTO): Promise<Room> {
  const rooms = await getRooms();
  if (rooms.some((r) => r.number === dto.number)) {
    throw new Error(`Pokój o numerze "${dto.number}" już istnieje`);
  }
  const now = new Date().toISOString();
  const newRoom: Room = {
    id: crypto.randomUUID(),
    room_type_id: dto.room_type_id,
    number: dto.number,
    name: dto.name ?? null,
    floor: dto.floor ?? null,
    is_active: dto.is_active ?? true,
    notes: dto.notes ?? null,
    created_at: now,
    updated_at: now,
  };
  rooms.push(newRoom);
  await writeCollection(R.file, R.root, R.item, rooms.map(serializeRoom));
  return newRoom;
}

export async function updateRoom(id: string, dto: UpdateRoomDTO): Promise<Room> {
  const rooms = await getRooms();
  const idx = rooms.findIndex((r) => r.id === id);
  if (idx === -1) throw new Error(`Pokój ${id} nie istnieje`);

  const updated: Room = {
    ...rooms[idx],
    ...dto,
    name: dto.name !== undefined ? (dto.name ?? null) : rooms[idx].name,
    floor: dto.floor !== undefined ? (dto.floor ?? null) : rooms[idx].floor,
    notes: dto.notes !== undefined ? (dto.notes ?? null) : rooms[idx].notes,
    updated_at: new Date().toISOString(),
  };
  rooms[idx] = updated;
  await writeCollection(R.file, R.root, R.item, rooms.map(serializeRoom));
  return updated;
}

export async function deleteRoom(id: string): Promise<void> {
  const rooms = await getRooms();
  const filtered = rooms.filter((r) => r.id !== id);
  await writeCollection(R.file, R.root, R.item, filtered.map(serializeRoom));
}
