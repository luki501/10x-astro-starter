import * as React from "react";
import type { RoomType, Season, Price } from "@/types";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Save } from "lucide-react";

interface Props {
  roomTypes: RoomType[];
  seasons: Season[];
  prices: Price[];
}

type PriceKey = `${string}:${string}:${number}`;

function priceKey(roomTypeId: string, seasonId: string, guestCount: number): PriceKey {
  return `${roomTypeId}:${seasonId}:${guestCount}`;
}

export function PriceMatrix({ roomTypes, seasons, prices }: Props) {
  const [values, setValues] = React.useState<Record<PriceKey, string>>(() => {
    const map: Record<PriceKey, string> = {};
    for (const p of prices) {
      map[priceKey(p.room_type_id, p.season_id, p.guest_count)] = String(p.price_per_night);
    }
    return map;
  });
  const [saving, setSaving] = React.useState<PriceKey | null>(null);
  const [saved, setSaved] = React.useState<Set<PriceKey>>(new Set());

  async function savePrice(roomTypeId: string, seasonId: string, guestCount: number, rawValue: string) {
    const key = priceKey(roomTypeId, seasonId, guestCount);
    const value = parseFloat(rawValue);
    if (isNaN(value) || value < 0) return;

    setSaving(key);
    try {
      await fetch("/api/admin/ceny", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          room_type_id: roomTypeId,
          season_id: seasonId,
          guest_count: guestCount,
          price_per_night: value,
        }),
      });
      setSaved((prev) => new Set([...prev, key]));
      setTimeout(() => {
        setSaved((prev) => {
          const next = new Set(prev);
          next.delete(key);
          return next;
        });
      }, 2000);
    } finally {
      setSaving(null);
    }
  }

  if (roomTypes.length === 0) {
    return <p className="text-muted-foreground text-sm">Najpierw dodaj typy pokoi.</p>;
  }
  if (seasons.length === 0) {
    return <p className="text-muted-foreground text-sm">Najpierw dodaj sezony.</p>;
  }

  return (
    <div className="space-y-8">
      {roomTypes.map((rt) => (
        <div key={rt.id} className="border-border rounded-lg border p-4">
          <h3 className="mb-3 font-semibold">{rt.name}</h3>
          <div className="overflow-x-auto">
            <table className="min-w-full text-sm">
              <thead>
                <tr>
                  <th className="text-muted-foreground pr-4 pb-2 text-left font-medium">Liczba gości</th>
                  {seasons.map((s) => (
                    <th key={s.id} className="text-muted-foreground min-w-[140px] pr-3 pb-2 text-left font-medium">
                      {s.name}
                      <span className="block text-xs font-normal">
                        {s.start_date} – {s.end_date}
                      </span>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {Array.from({ length: rt.max_guests }, (_, i) => i + 1).map((gc) => (
                  <tr key={gc} className="border-border border-t">
                    <td className="py-2 pr-4 font-medium">
                      {gc} {gc === 1 ? "osoba" : gc < 5 ? "osoby" : "osób"}
                    </td>
                    {seasons.map((s) => {
                      const key = priceKey(rt.id, s.id, gc);
                      const val = values[key] ?? "";
                      const isSaving = saving === key;
                      const wasSaved = saved.has(key);
                      return (
                        <td key={s.id} className="py-2 pr-3">
                          <div className="flex items-center gap-1.5">
                            <Input
                              type="number"
                              min={0}
                              step={0.01}
                              value={val}
                              onChange={(e) => {
                                setValues((prev) => ({ ...prev, [key]: e.target.value }));
                              }}
                              onBlur={() => val && savePrice(rt.id, s.id, gc, val)}
                              placeholder="zł/noc"
                              className="h-8 w-28 text-sm"
                            />
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon"
                              className="h-8 w-8 shrink-0"
                              onClick={() => savePrice(rt.id, s.id, gc, val)}
                              disabled={isSaving || !val}
                              title="Zapisz cenę"
                            >
                              <Save className={`size-3.5 ${wasSaved ? "text-green-600" : ""}`} />
                            </Button>
                          </div>
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ))}
    </div>
  );
}
