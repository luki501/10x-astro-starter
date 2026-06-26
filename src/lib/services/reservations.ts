/* eslint-disable @typescript-eslint/no-base-to-string */
import { readCollection, writeCollection } from "@/lib/xml-store";
import type {
  Reservation,
  ReservationWithDetails,
  ReservationStatus,
  CalendarReservationBar,
  RoomWithType,
  CreateReservationDTO,
  UpdateReservationDTO,
} from "@/types";
import { getRoomsWithTypes } from "@/lib/services/rooms";
import { getGuestById, createGuest, updateGuest } from "@/lib/services/guests";
import { getPriceForBooking } from "@/lib/services/seasons";

const RES = { file: "reservations.xml", root: "reservations", item: "reservation" };

function normalizeReservation(raw: Record<string, unknown>): Reservation {
  return {
    id: String(raw.id ?? ""),
    room_id: String(raw.room_id ?? ""),
    guest_id: String(raw.guest_id ?? ""),
    check_in_date: String(raw.check_in_date ?? ""),
    check_out_date: String(raw.check_out_date ?? ""),
    guest_count: Number(raw.guest_count ?? 1),
    status: (raw.status ?? "potwierdzona") as ReservationStatus,
    total_price: raw.total_price !== "" && raw.total_price != null ? Number(raw.total_price) : null,
    notes: raw.notes ? String(raw.notes) : null,
    created_at: String(raw.created_at ?? ""),
    updated_at: String(raw.updated_at ?? ""),
  };
}

function serializeReservation(r: Reservation): Record<string, unknown> {
  return {
    id: r.id,
    room_id: r.room_id,
    guest_id: r.guest_id,
    check_in_date: r.check_in_date,
    check_out_date: r.check_out_date,
    guest_count: r.guest_count,
    status: r.status,
    total_price: r.total_price ?? "",
    notes: r.notes ?? "",
    created_at: r.created_at,
    updated_at: r.updated_at,
  };
}

function nightsBetween(checkIn: string, checkOut: string): number {
  return Math.round((new Date(checkOut).getTime() - new Date(checkIn).getTime()) / 86_400_000);
}

async function getAllReservations(): Promise<Reservation[]> {
  const raw = await readCollection(RES.file, RES.root, RES.item);
  return raw.map(normalizeReservation);
}

async function joinReservation(res: Reservation, rooms: RoomWithType[]): Promise<ReservationWithDetails | null> {
  const room = rooms.find((r) => r.id === res.room_id);
  const guest = await getGuestById(res.guest_id);
  if (!room || !guest) return null;
  return { ...res, room, guest };
}

export async function checkAvailability(
  roomId: string,
  checkIn: string,
  checkOut: string,
  excludeId?: string,
): Promise<boolean> {
  const reservations = await getAllReservations();
  const conflict = reservations.some(
    (r) =>
      r.room_id === roomId &&
      r.status !== "anulowana" &&
      r.id !== excludeId &&
      r.check_in_date < checkOut &&
      r.check_out_date > checkIn,
  );
  return !conflict;
}

export async function getReservations(filters?: {
  roomId?: string;
  guestId?: string;
  status?: ReservationStatus;
  dateFrom?: string;
  dateTo?: string;
}): Promise<ReservationWithDetails[]> {
  let reservations = await getAllReservations();

  if (filters?.roomId) reservations = reservations.filter((r) => r.room_id === filters.roomId);
  if (filters?.guestId) reservations = reservations.filter((r) => r.guest_id === filters.guestId);
  if (filters?.status) reservations = reservations.filter((r) => r.status === filters.status);
  if (filters?.dateFrom) {
    const df = filters.dateFrom;
    reservations = reservations.filter((r) => r.check_out_date > df);
  }
  if (filters?.dateTo) {
    const dt = filters.dateTo;
    reservations = reservations.filter((r) => r.check_in_date < dt);
  }

  reservations.sort((a, b) => b.check_in_date.localeCompare(a.check_in_date));

  const rooms = await getRoomsWithTypes();
  const details = await Promise.all(reservations.map((r) => joinReservation(r, rooms)));
  return details.filter((d): d is ReservationWithDetails => d !== null);
}

export async function getReservationById(id: string): Promise<ReservationWithDetails | null> {
  const reservations = await getAllReservations();
  const res = reservations.find((r) => r.id === id);
  if (!res) return null;

  const rooms = await getRoomsWithTypes();
  return joinReservation(res, rooms);
}

export async function createReservation(dto: CreateReservationDTO): Promise<Reservation> {
  if (dto.check_out_date <= dto.check_in_date) {
    throw new Error("Data wymeldowania musi być po dacie zameldowania");
  }

  const available = await checkAvailability(dto.room_id, dto.check_in_date, dto.check_out_date);
  if (!available) {
    throw new Error("Wybrany pokój jest już zajęty w tym terminie");
  }

  const rooms = await getRoomsWithTypes();
  const room = rooms.find((r) => r.id === dto.room_id);
  if (!room) throw new Error("Pokój nie istnieje");

  const guest = await createGuest(dto.guest);

  const nights = nightsBetween(dto.check_in_date, dto.check_out_date);
  const pricePerNight = await getPriceForBooking(room.room_type_id, dto.check_in_date, dto.guest_count);
  const totalPrice = pricePerNight !== null ? pricePerNight * nights : null;

  const reservations = await getAllReservations();
  const now = new Date().toISOString();
  const newReservation: Reservation = {
    id: crypto.randomUUID(),
    room_id: dto.room_id,
    guest_id: guest.id,
    check_in_date: dto.check_in_date,
    check_out_date: dto.check_out_date,
    guest_count: dto.guest_count,
    status: "potwierdzona",
    total_price: totalPrice,
    notes: dto.notes ?? null,
    created_at: now,
    updated_at: now,
  };

  reservations.push(newReservation);
  await writeCollection(RES.file, RES.root, RES.item, reservations.map(serializeReservation));
  return newReservation;
}

export async function updateReservation(id: string, dto: UpdateReservationDTO): Promise<Reservation> {
  const reservations = await getAllReservations();
  const idx = reservations.findIndex((r) => r.id === id);
  if (idx === -1) throw new Error(`Rezerwacja ${id} nie istnieje`);

  const current = reservations[idx];

  if (dto.check_in_date || dto.check_out_date) {
    const newCheckIn = dto.check_in_date ?? current.check_in_date;
    const newCheckOut = dto.check_out_date ?? current.check_out_date;

    if (newCheckOut <= newCheckIn) {
      throw new Error("Data wymeldowania musi być po dacie zameldowania");
    }

    const available = await checkAvailability(current.room_id, newCheckIn, newCheckOut, id);
    if (!available) {
      throw new Error("Wybrany pokój jest już zajęty w tym terminie");
    }
  }

  if (dto.guest) {
    await updateGuest(current.guest_id, dto.guest);
  }

  const updatedCheckIn = dto.check_in_date ?? current.check_in_date;
  const updatedCheckOut = dto.check_out_date ?? current.check_out_date;
  const updatedGuestCount = dto.guest_count ?? current.guest_count;

  let totalPrice = current.total_price;
  if (dto.check_in_date || dto.check_out_date || dto.guest_count) {
    const rooms = await getRoomsWithTypes();
    const room = rooms.find((r) => r.id === current.room_id);
    if (room) {
      const nights = nightsBetween(updatedCheckIn, updatedCheckOut);
      const pricePerNight = await getPriceForBooking(room.room_type_id, updatedCheckIn, updatedGuestCount);
      totalPrice = pricePerNight !== null ? pricePerNight * nights : null;
    }
  }

  const updated: Reservation = {
    ...current,
    check_in_date: updatedCheckIn,
    check_out_date: updatedCheckOut,
    guest_count: updatedGuestCount,
    status: dto.status ?? current.status,
    notes: dto.notes !== undefined ? (dto.notes ?? null) : current.notes,
    total_price: totalPrice,
    updated_at: new Date().toISOString(),
  };

  reservations[idx] = updated;
  await writeCollection(RES.file, RES.root, RES.item, reservations.map(serializeReservation));
  return updated;
}

export async function cancelReservation(id: string): Promise<Reservation> {
  return updateReservation(id, { status: "anulowana" });
}

export async function getCalendarData(
  from: string,
  to: string,
): Promise<{ rooms: RoomWithType[]; bars: CalendarReservationBar[] }> {
  const [reservations, rooms] = await Promise.all([getAllReservations(), getRoomsWithTypes({ isActive: true })]);

  const relevant = reservations.filter(
    (r) => r.status !== "anulowana" && r.check_in_date < to && r.check_out_date > from,
  );

  const guestIds = [...new Set(relevant.map((r) => r.guest_id))];
  const guestResults = await Promise.all(guestIds.map((id) => getGuestById(id)));
  const guestMap = new Map(guestResults.filter((g): g is NonNullable<typeof g> => g !== null).map((g) => [g.id, g]));

  const roomMap = new Map(rooms.map((r) => [r.id, r]));

  const bars: CalendarReservationBar[] = relevant
    .map((r) => {
      const room = roomMap.get(r.room_id);
      const guest = guestMap.get(r.guest_id);
      if (!room || !guest) return null;
      return {
        reservation_id: r.id,
        room_id: r.room_id,
        room_number: room.number,
        guest_name: `${guest.first_name} ${guest.last_name}`,
        check_in_date: r.check_in_date,
        check_out_date: r.check_out_date,
        status: r.status,
        nights: nightsBetween(r.check_in_date, r.check_out_date),
      };
    })
    .filter((b): b is CalendarReservationBar => b !== null);

  return { rooms, bars };
}

export async function getRecentReservations(limit = 5): Promise<ReservationWithDetails[]> {
  const all = await getReservations();
  return all.slice(0, limit);
}
