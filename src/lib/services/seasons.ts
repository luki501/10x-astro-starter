/* eslint-disable @typescript-eslint/no-base-to-string */
import { readCollection, writeCollection } from "@/lib/xml-store";
import type { Season, Price, CreateSeasonDTO, UpdateSeasonDTO, CreatePriceDTO } from "@/types";

const S = { file: "seasons.xml", root: "seasons", item: "season" };
const P = { file: "prices.xml", root: "prices", item: "price" };

// ─── Seasons ─────────────────────────────────────────────────────────────────

function normalizeSeason(raw: Record<string, unknown>): Season {
  return {
    id: String(raw.id ?? ""),
    name: String(raw.name ?? ""),
    start_date: String(raw.start_date ?? ""),
    end_date: String(raw.end_date ?? ""),
    created_at: String(raw.created_at ?? ""),
    updated_at: String(raw.updated_at ?? ""),
  };
}

function serializeSeason(s: Season): Record<string, unknown> {
  return {
    id: s.id,
    name: s.name,
    start_date: s.start_date,
    end_date: s.end_date,
    created_at: s.created_at,
    updated_at: s.updated_at,
  };
}

export async function getSeasons(): Promise<Season[]> {
  const raw = await readCollection(S.file, S.root, S.item);
  return raw.map(normalizeSeason);
}

export async function getSeasonById(id: string): Promise<Season | null> {
  const seasons = await getSeasons();
  return seasons.find((s) => s.id === id) ?? null;
}

export async function createSeason(dto: CreateSeasonDTO): Promise<Season> {
  if (dto.end_date < dto.start_date) {
    throw new Error("Data końca sezonu musi być po dacie początku");
  }
  const seasons = await getSeasons();
  const now = new Date().toISOString();
  const newSeason: Season = {
    id: crypto.randomUUID(),
    name: dto.name,
    start_date: dto.start_date,
    end_date: dto.end_date,
    created_at: now,
    updated_at: now,
  };
  seasons.push(newSeason);
  await writeCollection(S.file, S.root, S.item, seasons.map(serializeSeason));
  return newSeason;
}

export async function updateSeason(id: string, dto: UpdateSeasonDTO): Promise<Season> {
  const seasons = await getSeasons();
  const idx = seasons.findIndex((s) => s.id === id);
  if (idx === -1) throw new Error(`Sezon ${id} nie istnieje`);

  const updated: Season = {
    ...seasons[idx],
    ...dto,
    updated_at: new Date().toISOString(),
  };
  if (updated.end_date < updated.start_date) {
    throw new Error("Data końca sezonu musi być po dacie początku");
  }
  seasons[idx] = updated;
  await writeCollection(S.file, S.root, S.item, seasons.map(serializeSeason));
  return updated;
}

export async function deleteSeason(id: string): Promise<void> {
  const prices = await getPrices();
  if (prices.some((p) => p.season_id === id)) {
    throw new Error("Nie można usunąć sezonu — posiada przypisane ceny");
  }
  const seasons = await getSeasons();
  const filtered = seasons.filter((s) => s.id !== id);
  await writeCollection(S.file, S.root, S.item, filtered.map(serializeSeason));
}

// ─── Prices ──────────────────────────────────────────────────────────────────

function normalizePrice(raw: Record<string, unknown>): Price {
  return {
    id: String(raw.id ?? ""),
    room_type_id: String(raw.room_type_id ?? ""),
    season_id: String(raw.season_id ?? ""),
    guest_count: Number(raw.guest_count ?? 1),
    price_per_night: Number(raw.price_per_night ?? 0),
    created_at: String(raw.created_at ?? ""),
    updated_at: String(raw.updated_at ?? ""),
  };
}

function serializePrice(p: Price): Record<string, unknown> {
  return {
    id: p.id,
    room_type_id: p.room_type_id,
    season_id: p.season_id,
    guest_count: p.guest_count,
    price_per_night: p.price_per_night,
    created_at: p.created_at,
    updated_at: p.updated_at,
  };
}

export async function getPrices(filters?: { roomTypeId?: string; seasonId?: string }): Promise<Price[]> {
  const raw = await readCollection(P.file, P.root, P.item);
  let prices = raw.map(normalizePrice);

  if (filters?.roomTypeId !== undefined) {
    prices = prices.filter((p) => p.room_type_id === filters.roomTypeId);
  }
  if (filters?.seasonId !== undefined) {
    prices = prices.filter((p) => p.season_id === filters.seasonId);
  }

  return prices;
}

export async function upsertPrice(dto: CreatePriceDTO): Promise<Price> {
  const prices = await getPrices();
  const now = new Date().toISOString();

  const existingIdx = prices.findIndex(
    (p) => p.room_type_id === dto.room_type_id && p.season_id === dto.season_id && p.guest_count === dto.guest_count,
  );

  if (existingIdx >= 0) {
    const updated: Price = {
      ...prices[existingIdx],
      price_per_night: dto.price_per_night,
      updated_at: now,
    };
    prices[existingIdx] = updated;
    await writeCollection(P.file, P.root, P.item, prices.map(serializePrice));
    return updated;
  }

  const newPrice: Price = {
    id: crypto.randomUUID(),
    room_type_id: dto.room_type_id,
    season_id: dto.season_id,
    guest_count: dto.guest_count,
    price_per_night: dto.price_per_night,
    created_at: now,
    updated_at: now,
  };
  prices.push(newPrice);
  await writeCollection(P.file, P.root, P.item, prices.map(serializePrice));
  return newPrice;
}

export async function deletePrice(id: string): Promise<void> {
  const prices = await getPrices();
  const filtered = prices.filter((p) => p.id !== id);
  await writeCollection(P.file, P.root, P.item, filtered.map(serializePrice));
}

export async function getPriceForBooking(
  roomTypeId: string,
  checkIn: string,
  guestCount: number,
): Promise<number | null> {
  const [seasons, prices] = await Promise.all([getSeasons(), getPrices()]);

  const matchingSeason = seasons.find((s) => s.start_date <= checkIn && s.end_date >= checkIn);
  if (!matchingSeason) return null;

  const price = prices.find(
    (p) => p.room_type_id === roomTypeId && p.season_id === matchingSeason.id && p.guest_count === guestCount,
  );

  return price?.price_per_night ?? null;
}
