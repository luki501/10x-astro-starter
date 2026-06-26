import * as React from "react";
import type { RoomType } from "@/types";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { AmenitiesEditor } from "./AmenitiesEditor";

interface Props {
  initial?: RoomType;
}

export function RoomTypeForm({ initial }: Props) {
  const isEdit = !!initial;
  const [amenities, setAmenities] = React.useState<string[]>(initial?.amenities ?? []);
  const [error, setError] = React.useState<string | null>(null);
  const [loading, setLoading] = React.useState(false);

  const [name, setName] = React.useState(initial?.name ?? "");
  const [slug, setSlug] = React.useState(initial?.slug ?? "");
  const [description, setDescription] = React.useState(initial?.description ?? "");
  const [maxGuests, setMaxGuests] = React.useState(String(initial?.max_guests ?? 2));

  function autoSlug(n: string) {
    return n
      .toLowerCase()
      .replace(/\s+/g, "-")
      .replace(/[^a-z0-9-]/g, "")
      .replace(/-+/g, "-");
  }

  async function handleSubmit(e: React.SyntheticEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setLoading(true);

    const body = {
      name,
      slug,
      description: description || undefined,
      max_guests: Number(maxGuests),
      amenities,
    };

    const url = initial ? `/api/admin/typy-pokoi/${initial.id}` : "/api/admin/typy-pokoi";
    const method = initial ? "PUT" : "POST";

    try {
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });

      if (res.ok) {
        window.location.href = "/admin/pokoje/typy";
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
        <Label htmlFor="name">Nazwa *</Label>
        <Input
          id="name"
          value={name}
          onChange={(e) => {
            setName(e.target.value);
            if (!isEdit) setSlug(autoSlug(e.target.value));
          }}
          required
        />
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="slug">Slug *</Label>
        <Input
          id="slug"
          value={slug}
          onChange={(e) => {
            setSlug(e.target.value);
          }}
          pattern="[a-z0-9-]+"
          required
        />
        <p className="text-muted-foreground text-xs">Tylko małe litery, cyfry i myślniki</p>
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="description">Opis</Label>
        <Textarea
          id="description"
          value={description}
          onChange={(e) => {
            setDescription(e.target.value);
          }}
          rows={3}
        />
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="max_guests">Maksymalna liczba gości *</Label>
        <Input
          id="max_guests"
          type="number"
          min={1}
          max={20}
          value={maxGuests}
          onChange={(e) => {
            setMaxGuests(e.target.value);
          }}
          required
        />
      </div>

      <div className="space-y-1.5">
        <Label>Udogodnienia</Label>
        <AmenitiesEditor value={amenities} onChange={setAmenities} />
      </div>

      <div className="flex gap-2 pt-2">
        <Button type="submit" disabled={loading}>
          {loading ? "Zapisywanie..." : isEdit ? "Zapisz zmiany" : "Utwórz typ pokoju"}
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
