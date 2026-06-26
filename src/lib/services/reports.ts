import type { OccupancyReport, RevenueReport } from "@/types";
import { getRoomsWithTypes } from "@/lib/services/rooms";
import { getReservations } from "@/lib/services/reservations";

function nightsBetween(a: string, b: string): number {
  return Math.round((new Date(b).getTime() - new Date(a).getTime()) / 86_400_000);
}

function clamp(date: string, from: string, to: string): string {
  if (date < from) return from;
  if (date > to) return to;
  return date;
}

function occupiedNightsInPeriod(checkIn: string, checkOut: string, from: string, to: string): number {
  const start = clamp(checkIn, from, to);
  const end = clamp(checkOut, from, to);
  return end > start ? nightsBetween(start, end) : 0;
}

export async function getOccupancyReport(from: string, to: string): Promise<OccupancyReport> {
  const [rooms, reservations] = await Promise.all([
    getRoomsWithTypes({ isActive: true }),
    getReservations({ dateFrom: from, dateTo: to }),
  ]);

  const periodNights = nightsBetween(from, to);
  const totalRoomNights = rooms.length * periodNights;

  const activeReservations = reservations.filter((r) => r.status !== "anulowana");

  const occupiedRoomNights = activeReservations.reduce(
    (sum, r) => sum + occupiedNightsInPeriod(r.check_in_date, r.check_out_date, from, to),
    0,
  );

  const byTypeMap = new Map<string, { name: string; total: number; occupied: number }>();
  for (const room of rooms) {
    const key = room.room_type_id;
    if (!byTypeMap.has(key)) {
      byTypeMap.set(key, { name: room.room_type.name, total: 0, occupied: 0 });
    }
    const typeEntry = byTypeMap.get(key);
    if (typeEntry) typeEntry.total += periodNights;
  }

  for (const r of activeReservations) {
    const room = rooms.find((rm) => rm.id === r.room_id);
    if (!room) continue;
    const key = room.room_type_id;
    const nights = occupiedNightsInPeriod(r.check_in_date, r.check_out_date, from, to);
    const typeEntry = byTypeMap.get(key);
    if (typeEntry) typeEntry.occupied += nights;
  }

  const byRoomType = Array.from(byTypeMap.entries()).map(([id, data]) => ({
    room_type_id: id,
    room_type_name: data.name,
    occupancy_rate: data.total > 0 ? data.occupied / data.total : 0,
  }));

  return {
    period_start: from,
    period_end: to,
    total_room_nights: totalRoomNights,
    occupied_room_nights: occupiedRoomNights,
    occupancy_rate: totalRoomNights > 0 ? occupiedRoomNights / totalRoomNights : 0,
    by_room_type: byRoomType,
  };
}

export async function getRevenueReport(from: string, to: string): Promise<RevenueReport> {
  const [rooms, reservations] = await Promise.all([
    getRoomsWithTypes({ isActive: true }),
    getReservations({ dateFrom: from, dateTo: to }),
  ]);

  const paid = reservations.filter((r) => r.status === "potwierdzona" || r.status === "zakonczona");

  const totalRevenue = paid.reduce((sum, r) => sum + (r.total_price ?? 0), 0);
  const reservationCount = paid.length;

  const totalNights = paid.reduce((sum, r) => sum + nightsBetween(r.check_in_date, r.check_out_date), 0);

  const byTypeMap = new Map<string, { name: string; revenue: number; count: number }>();
  for (const room of rooms) {
    if (!byTypeMap.has(room.room_type_id)) {
      byTypeMap.set(room.room_type_id, { name: room.room_type.name, revenue: 0, count: 0 });
    }
  }

  for (const r of paid) {
    const room = rooms.find((rm) => rm.id === r.room_id);
    if (!room) continue;
    const entry = byTypeMap.get(room.room_type_id);
    if (entry) {
      entry.revenue += r.total_price ?? 0;
      entry.count += 1;
    }
  }

  const byRoomType = Array.from(byTypeMap.entries()).map(([id, data]) => ({
    room_type_id: id,
    room_type_name: data.name,
    revenue: data.revenue,
    reservation_count: data.count,
  }));

  return {
    period_start: from,
    period_end: to,
    total_revenue: totalRevenue,
    reservation_count: reservationCount,
    avg_stay_nights: reservationCount > 0 ? totalNights / reservationCount : 0,
    by_room_type: byRoomType,
  };
}
