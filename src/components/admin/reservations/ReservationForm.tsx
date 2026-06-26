import * as React from "react";
import type { RoomWithType } from "@/types";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

interface Props {
  rooms: RoomWithType[];
}

function nightsBetween(a: string, b: string): number {
  if (!a || !b || b <= a) return 0;
  return Math.round((new Date(b).getTime() - new Date(a).getTime()) / 86_400_000);
}

export function ReservationForm({ rooms }: Props) {
  const [error, setError] = React.useState<string | null>(null);
  const [loading, setLoading] = React.useState(false);

  // Guest fields
  const [firstName, setFirstName] = React.useState("");
  const [lastName, setLastName] = React.useState("");
  const [phone, setPhone] = React.useState("");
  const [email, setEmail] = React.useState("");
  const [guestNote, setGuestNote] = React.useState("");

  // Reservation fields
  const [roomId, setRoomId] = React.useState("");
  const [checkIn, setCheckIn] = React.useState("");
  const [checkOut, setCheckOut] = React.useState("");
  const [guestCount, setGuestCount] = React.useState("1");
  const [notes, setNotes] = React.useState("");

  // Price preview
  const [pricePreview, setPricePreview] = React.useState<number | null>(null);
  const [loadingPrice, setLoadingPrice] = React.useState(false);

  const selectedRoom = rooms.find((r) => r.id === roomId);
  const maxGuests = selectedRoom?.room_type.max_guests ?? 10;
  const nights = nightsBetween(checkIn, checkOut);

  // Group rooms by type
  const byType = React.useMemo(() => {
    const map = new Map<string, { typeName: string; rooms: RoomWithType[] }>();
    for (const r of rooms) {
      if (!map.has(r.room_type_id)) {
        map.set(r.room_type_id, { typeName: r.room_type.name, rooms: [] });
      }
      map.get(r.room_type_id)?.rooms.push(r);
    }
    return [...map.values()];
  }, [rooms]);

  const roomTypeId = selectedRoom?.room_type_id;

  // Fetch price preview

  React.useEffect(() => {
    if (!roomId || !checkIn || !checkOut || !guestCount || !roomTypeId || checkOut <= checkIn) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setPricePreview(null);
      return;
    }
    const controller = new AbortController();
    setLoadingPrice(true);
    fetch(`/api/admin/ceny?room_type_id=${roomTypeId}&check_in=${checkIn}&guest_count=${guestCount}`, {
      signal: controller.signal,
    })
      .then((r) => r.json())
      .then((data: unknown) => {
        if (Array.isArray(data) && data.length > 0) {
          const price = data[0] as { price_per_night: number };
          setPricePreview(price.price_per_night * nights);
        } else {
          setPricePreview(null);
        }
        setLoadingPrice(false);
      })
      .catch(() => {
        setLoadingPrice(false);
      });

    return () => {
      controller.abort();
    };
  }, [roomId, checkIn, checkOut, guestCount, nights, roomTypeId]);

  async function handleSubmit(e: React.SyntheticEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setLoading(true);

    const body = {
      room_id: roomId,
      guest: {
        first_name: firstName,
        last_name: lastName,
        phone: phone || undefined,
        email: email || undefined,
        note: guestNote || undefined,
      },
      check_in_date: checkIn,
      check_out_date: checkOut,
      guest_count: Number(guestCount),
      notes: notes || undefined,
    };

    try {
      const res = await fetch("/api/admin/rezerwacje", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });

      if (res.ok) {
        const data = (await res.json()) as { id: string };
        window.location.href = `/admin/rezerwacje/${data.id}`;
      } else {
        const data = (await res.json()) as { error: unknown };
        setError(typeof data.error === "string" ? data.error : "Błąd walidacji");
      }
    } catch {
      setError("Błąd połączenia");
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="max-w-2xl space-y-6">
      {error && (
        <div className="border-destructive/30 bg-destructive/10 text-destructive rounded-md border px-3 py-2 text-sm">
          {error}
        </div>
      )}

      {/* Guest data */}
      <section className="space-y-3">
        <h2 className="text-muted-foreground text-sm font-semibold tracking-wide uppercase">Dane gościa</h2>
        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-1.5">
            <Label htmlFor="first_name">Imię *</Label>
            <Input
              id="first_name"
              value={firstName}
              onChange={(e) => {
                setFirstName(e.target.value);
              }}
              required
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="last_name">Nazwisko *</Label>
            <Input
              id="last_name"
              value={lastName}
              onChange={(e) => {
                setLastName(e.target.value);
              }}
              required
            />
          </div>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-1.5">
            <Label htmlFor="phone">Telefon</Label>
            <Input
              id="phone"
              type="tel"
              value={phone}
              onChange={(e) => {
                setPhone(e.target.value);
              }}
              placeholder="+48 123 456 789"
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="email">Email</Label>
            <Input
              id="email"
              type="email"
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
              }}
            />
          </div>
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="guest_note">Uwaga o gościu</Label>
          <Input
            id="guest_note"
            value={guestNote}
            onChange={(e) => {
              setGuestNote(e.target.value);
            }}
            placeholder="Specjalne wymagania, historia gościa..."
          />
        </div>
      </section>

      {/* Reservation details */}
      <section className="space-y-3">
        <h2 className="text-muted-foreground text-sm font-semibold tracking-wide uppercase">Szczegóły rezerwacji</h2>

        <div className="space-y-1.5">
          <Label htmlFor="room_id">Pokój *</Label>
          <Select value={roomId} onValueChange={setRoomId} required>
            <SelectTrigger id="room_id">
              <SelectValue placeholder="Wybierz pokój" />
            </SelectTrigger>
            <SelectContent>
              {byType.map((group) => (
                <SelectGroup key={group.typeName}>
                  <SelectLabel>{group.typeName}</SelectLabel>
                  {group.rooms.map((r) => (
                    <SelectItem key={r.id} value={r.id}>
                      Pokój {r.number}
                      {r.name ? ` — ${r.name}` : ""} (max {r.room_type.max_guests} os.)
                    </SelectItem>
                  ))}
                </SelectGroup>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="grid grid-cols-3 gap-3">
          <div className="space-y-1.5">
            <Label htmlFor="check_in">Zameldowanie *</Label>
            <Input
              id="check_in"
              type="date"
              value={checkIn}
              onChange={(e) => {
                setCheckIn(e.target.value);
              }}
              required
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="check_out">Wymeldowanie *</Label>
            <Input
              id="check_out"
              type="date"
              value={checkOut}
              min={checkIn || undefined}
              onChange={(e) => {
                setCheckOut(e.target.value);
              }}
              required
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="guest_count">Liczba gości *</Label>
            <Select value={guestCount} onValueChange={setGuestCount}>
              <SelectTrigger id="guest_count">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {Array.from({ length: maxGuests }, (_, i) => i + 1).map((n) => (
                  <SelectItem key={n} value={String(n)}>
                    {n} {n === 1 ? "osoba" : n < 5 ? "osoby" : "osób"}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>

        {/* Price preview */}
        {nights > 0 && (
          <div className="bg-muted/50 rounded-md px-4 py-3 text-sm">
            <span className="text-muted-foreground">
              {nights} {nights === 1 ? "noc" : nights < 5 ? "noce" : "nocy"} ×{" "}
            </span>
            {loadingPrice ? (
              <span className="text-muted-foreground">pobieranie ceny...</span>
            ) : pricePreview !== null ? (
              <>
                <span className="font-semibold">{(pricePreview / nights).toFixed(0)} zł/noc</span>
                <span className="ml-2 font-bold">= {pricePreview.toFixed(0)} zł łącznie</span>
              </>
            ) : (
              <span className="text-muted-foreground">brak ceny dla wybranej konfiguracji</span>
            )}
          </div>
        )}

        <div className="space-y-1.5">
          <Label htmlFor="notes">Uwagi do rezerwacji</Label>
          <Textarea
            id="notes"
            value={notes}
            onChange={(e) => {
              setNotes(e.target.value);
            }}
            rows={2}
            placeholder="Dodatkowe informacje..."
          />
        </div>
      </section>

      <div className="flex gap-2 pt-2">
        <Button type="submit" disabled={loading}>
          {loading ? "Tworzenie..." : "Utwórz rezerwację"}
        </Button>
        <Button
          type="button"
          variant="outline"
          onClick={() => {
            history.back();
          }}
        >
          Anuluj
        </Button>
      </div>
    </form>
  );
}
