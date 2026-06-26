import * as React from "react";
import type { Room, RoomType } from "@/types";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

interface Props {
  initial?: Room;
  roomTypes: RoomType[];
}

export function RoomForm({ initial, roomTypes }: Props) {
  const isEdit = !!initial;
  const [error, setError] = React.useState<string | null>(null);
  const [loading, setLoading] = React.useState(false);

  const [roomTypeId, setRoomTypeId] = React.useState(initial?.room_type_id ?? "");
  const [number, setNumber] = React.useState(initial?.number ?? "");
  const [name, setName] = React.useState(initial?.name ?? "");
  const [floor, setFloor] = React.useState(initial?.floor !== null ? String(initial?.floor ?? "") : "");
  const [isActive, setIsActive] = React.useState(initial?.is_active ?? true);
  const [notes, setNotes] = React.useState(initial?.notes ?? "");

  async function handleSubmit(e: React.SyntheticEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setLoading(true);

    const body = {
      room_type_id: roomTypeId,
      number,
      name: name || undefined,
      floor: floor ? Number(floor) : undefined,
      is_active: isActive,
      notes: notes || undefined,
    };

    const url = initial ? `/api/admin/pokoje/${initial.id}` : "/api/admin/pokoje";
    const method = initial ? "PUT" : "POST";

    try {
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });

      if (res.ok) {
        window.location.href = "/admin/pokoje";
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
    <form onSubmit={handleSubmit} className="max-w-lg space-y-4">
      {error && (
        <div className="border-destructive/30 bg-destructive/10 text-destructive rounded-md border px-3 py-2 text-sm">
          {error}
        </div>
      )}

      <div className="space-y-1.5">
        <Label htmlFor="room_type_id">Typ pokoju *</Label>
        <Select value={roomTypeId} onValueChange={setRoomTypeId} required>
          <SelectTrigger id="room_type_id">
            <SelectValue placeholder="Wybierz typ pokoju" />
          </SelectTrigger>
          <SelectContent>
            {roomTypes.map((rt) => (
              <SelectItem key={rt.id} value={rt.id}>
                {rt.name} (max {rt.max_guests} osób)
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div className="space-y-1.5">
          <Label htmlFor="number">Numer pokoju *</Label>
          <Input
            id="number"
            value={number}
            onChange={(e) => {
              setNumber(e.target.value);
            }}
            required
            placeholder="np. 101"
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="floor">Piętro</Label>
          <Input
            id="floor"
            type="number"
            value={floor}
            onChange={(e) => {
              setFloor(e.target.value);
            }}
            placeholder="np. 1"
          />
        </div>
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="name">Nazwa pokoju (opcjonalna)</Label>
        <Input
          id="name"
          value={name}
          onChange={(e) => {
            setName(e.target.value);
          }}
          placeholder="np. Apartament z widokiem na góry"
        />
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="notes">Uwagi wewnętrzne</Label>
        <Textarea
          id="notes"
          value={notes}
          onChange={(e) => {
            setNotes(e.target.value);
          }}
          rows={2}
          placeholder="Uwagi widoczne tylko dla admina"
        />
      </div>

      <div className="flex items-center gap-2">
        <input
          id="is_active"
          type="checkbox"
          checked={isActive}
          onChange={(e) => {
            setIsActive(e.target.checked);
          }}
          className="border-border rounded"
        />
        <Label htmlFor="is_active">Pokój aktywny</Label>
      </div>

      <div className="flex gap-2 pt-2">
        <Button type="submit" disabled={loading}>
          {loading ? "Zapisywanie..." : isEdit ? "Zapisz zmiany" : "Utwórz pokój"}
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
