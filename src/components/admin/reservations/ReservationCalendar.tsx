import * as React from "react";
import type { CalendarReservationBar, RoomWithType, ReservationStatus } from "@/types";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface Props {
  rooms: RoomWithType[];
  bars: CalendarReservationBar[];
  initialFrom: string;
}

const CELL_WIDTH = 36;
const DAYS = 30;

const STATUS_COLORS: Record<ReservationStatus, string> = {
  potwierdzona: "bg-blue-500 text-white",
  anulowana: "bg-red-300 text-red-900 opacity-60",
  zakonczona: "bg-gray-400 text-white",
};

function addDays(dateStr: string, days: number): string {
  const d = new Date(dateStr);
  d.setDate(d.getDate() + days);
  return d.toISOString().split("T")[0];
}

function dayIndex(windowStart: string, dateStr: string): number {
  return Math.round((new Date(dateStr).getTime() - new Date(windowStart).getTime()) / 86_400_000);
}

function formatDateShort(dateStr: string): string {
  const d = new Date(dateStr);
  return d.toLocaleDateString("pl-PL", { day: "2-digit", month: "2-digit" });
}

function formatMonth(dateStr: string): string {
  const d = new Date(dateStr);
  return d.toLocaleDateString("pl-PL", { month: "long", year: "numeric" });
}

export function ReservationCalendar({ rooms, bars: initialBars, initialFrom }: Props) {
  const [windowStart, setWindowStart] = React.useState(initialFrom);
  const [bars, setBars] = React.useState(initialBars);
  const [loading, setLoading] = React.useState(false);

  async function fetchBars(from: string) {
    setLoading(true);
    try {
      const to = addDays(from, DAYS);
      const res = await fetch(`/api/admin/rezerwacje?format=calendar&from=${from}&to=${to}`);
      const data = (await res.json()) as { bars: CalendarReservationBar[] };
      setBars(data.bars);
    } finally {
      setLoading(false);
    }
  }

  function navigate(direction: "prev" | "next") {
    const days = direction === "prev" ? -DAYS : DAYS;
    const newStart = addDays(windowStart, days);
    setWindowStart(newStart);
    void fetchBars(newStart);
  }

  const days = Array.from({ length: DAYS }, (_, i) => addDays(windowStart, i));
  const today = new Date().toISOString().split("T")[0];

  return (
    <div className="overflow-x-auto">
      {/* Navigation */}
      <div className="mb-4 flex items-center gap-3">
        <Button
          variant="outline"
          size="icon"
          onClick={() => {
            navigate("prev");
          }}
          disabled={loading}
        >
          <ChevronLeft className="size-4" />
        </Button>
        <span className="text-sm font-medium capitalize">{formatMonth(windowStart)}</span>
        <Button
          variant="outline"
          size="icon"
          onClick={() => {
            navigate("next");
          }}
          disabled={loading}
        >
          <ChevronRight className="size-4" />
        </Button>
        {loading && <span className="text-muted-foreground text-xs">Ładowanie...</span>}
      </div>

      <div className="relative min-w-max">
        {/* Header row — dates */}
        <div className="flex">
          <div className="w-24 shrink-0" />
          {days.map((day) => {
            const isToday = day === today;
            const d = new Date(day);
            const dayOfWeek = d.getDay();
            const isWeekend = dayOfWeek === 0 || dayOfWeek === 6;
            return (
              <div
                key={day}
                style={{ width: CELL_WIDTH }}
                className={cn(
                  "border-border shrink-0 border-l pb-1 text-center text-[10px]",
                  isToday && "text-primary font-bold",
                  isWeekend && !isToday && "text-muted-foreground",
                )}
              >
                {formatDateShort(day)}
              </div>
            );
          })}
        </div>

        {/* Rows — one per room */}
        {rooms.map((room) => {
          const roomBars = bars.filter((b) => b.room_id === room.id);
          return (
            <div key={room.id} className="border-border relative flex h-10 items-center border-t">
              {/* Room label */}
              <div className="text-muted-foreground w-24 shrink-0 pr-2 text-right text-xs font-medium">
                Pok. {room.number}
              </div>

              {/* Day cells */}
              <div className="relative flex h-full">
                {days.map((day) => {
                  const isToday = day === today;
                  const d = new Date(day);
                  const isWeekend = d.getDay() === 0 || d.getDay() === 6;
                  return (
                    <div
                      key={day}
                      style={{ width: CELL_WIDTH }}
                      className={cn(
                        "border-border/50 h-full shrink-0 border-l",
                        isWeekend && "bg-muted/30",
                        isToday && "bg-primary/5",
                      )}
                    />
                  );
                })}

                {/* Reservation bars */}
                {roomBars.map((bar) => {
                  const startIdx = Math.max(dayIndex(windowStart, bar.check_in_date), 0);
                  const endIdx = Math.min(dayIndex(windowStart, bar.check_out_date), DAYS);
                  if (startIdx >= DAYS || endIdx <= 0) return null;
                  const left = startIdx * CELL_WIDTH;
                  const width = (endIdx - startIdx) * CELL_WIDTH - 2;

                  return (
                    <a
                      key={bar.reservation_id}
                      href={`/admin/rezerwacje/${bar.reservation_id}`}
                      className={cn(
                        "absolute top-1 flex h-8 cursor-pointer items-center overflow-hidden rounded px-1.5 text-[11px] font-medium transition-opacity hover:opacity-80",
                        STATUS_COLORS[bar.status],
                      )}
                      style={{ left, width }}
                      title={`${bar.guest_name} | ${bar.check_in_date} – ${bar.check_out_date}`}
                    >
                      <span className="truncate">{bar.guest_name}</span>
                    </a>
                  );
                })}
              </div>
            </div>
          );
        })}

        {rooms.length === 0 && (
          <div className="text-muted-foreground py-8 text-center text-sm">Brak aktywnych pokoi.</div>
        )}
      </div>
    </div>
  );
}
