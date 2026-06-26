// ─── DB / XML Row Types ──────────────────────────────────────────────────────

export interface RoomType {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  max_guests: number;
  amenities: string[];
  created_at: string;
  updated_at: string;
}

export interface Room {
  id: string;
  room_type_id: string;
  number: string;
  name: string | null;
  floor: number | null;
  is_active: boolean;
  notes: string | null;
  created_at: string;
  updated_at: string;
}

export interface Season {
  id: string;
  name: string;
  start_date: string;
  end_date: string;
  created_at: string;
  updated_at: string;
}

export interface Price {
  id: string;
  room_type_id: string;
  season_id: string;
  guest_count: number;
  price_per_night: number;
  created_at: string;
  updated_at: string;
}

export interface Guest {
  id: string;
  first_name: string;
  last_name: string;
  phone: string | null;
  email: string | null;
  note: string | null;
  created_at: string;
  updated_at: string;
}

export type ReservationStatus = "potwierdzona" | "anulowana" | "zakonczona";

export interface Reservation {
  id: string;
  room_id: string;
  guest_id: string;
  check_in_date: string;
  check_out_date: string;
  guest_count: number;
  status: ReservationStatus;
  total_price: number | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
}

// ─── Joined / View Types ─────────────────────────────────────────────────────

export interface RoomWithType extends Room {
  room_type: RoomType;
}

export interface ReservationWithDetails extends Reservation {
  room: RoomWithType;
  guest: Guest;
}

export interface PriceWithRefs extends Price {
  room_type: RoomType;
  season: Season;
}

// ─── DTOs ────────────────────────────────────────────────────────────────────

export interface CreateRoomTypeDTO {
  name: string;
  slug: string;
  description?: string;
  max_guests: number;
  amenities?: string[];
}

export type UpdateRoomTypeDTO = Partial<CreateRoomTypeDTO>;

export interface CreateRoomDTO {
  room_type_id: string;
  number: string;
  name?: string;
  floor?: number;
  is_active?: boolean;
  notes?: string;
}

export type UpdateRoomDTO = Partial<CreateRoomDTO>;

export interface CreateSeasonDTO {
  name: string;
  start_date: string;
  end_date: string;
}

export type UpdateSeasonDTO = Partial<CreateSeasonDTO>;

export interface CreatePriceDTO {
  room_type_id: string;
  season_id: string;
  guest_count: number;
  price_per_night: number;
}

export interface CreateGuestDTO {
  first_name: string;
  last_name: string;
  phone?: string;
  email?: string;
  note?: string;
}

export type UpdateGuestDTO = Partial<CreateGuestDTO>;

export interface CreateReservationDTO {
  room_id: string;
  guest: CreateGuestDTO;
  check_in_date: string;
  check_out_date: string;
  guest_count: number;
  notes?: string;
}

export interface UpdateReservationDTO {
  check_in_date?: string;
  check_out_date?: string;
  guest_count?: number;
  status?: ReservationStatus;
  notes?: string;
  guest?: UpdateGuestDTO;
}

// ─── Calendar / Report Types ──────────────────────────────────────────────────

export interface CalendarReservationBar {
  reservation_id: string;
  room_id: string;
  room_number: string;
  guest_name: string;
  check_in_date: string;
  check_out_date: string;
  status: ReservationStatus;
  nights: number;
}

export interface OccupancyReport {
  period_start: string;
  period_end: string;
  total_room_nights: number;
  occupied_room_nights: number;
  occupancy_rate: number;
  by_room_type: {
    room_type_id: string;
    room_type_name: string;
    occupancy_rate: number;
  }[];
}

export interface RevenueReport {
  period_start: string;
  period_end: string;
  total_revenue: number;
  reservation_count: number;
  avg_stay_nights: number;
  by_room_type: {
    room_type_id: string;
    room_type_name: string;
    revenue: number;
    reservation_count: number;
  }[];
}
