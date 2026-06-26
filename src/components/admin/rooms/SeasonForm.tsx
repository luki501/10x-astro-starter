import * as React from "react";
import type { Season } from "@/types";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";

interface Props {
  initial?: Season;
  onSuccess?: () => void;
}

export function SeasonForm({ initial, onSuccess }: Props) {
  const isEdit = !!initial;
  const [error, setError] = React.useState<string | null>(null);
  const [loading, setLoading] = React.useState(false);

  const [name, setName] = React.useState(initial?.name ?? "");
  const [startDate, setStartDate] = React.useState(initial?.start_date ?? "");
  const [endDate, setEndDate] = React.useState(initial?.end_date ?? "");

  async function handleSubmit(e: React.SyntheticEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setLoading(true);

    const url = initial ? `/api/admin/sezony/${initial.id}` : "/api/admin/sezony";
    const method = initial ? "PUT" : "POST";

    try {
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, start_date: startDate, end_date: endDate }),
      });

      if (res.ok) {
        if (onSuccess) {
          onSuccess();
        } else {
          window.location.reload();
        }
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
    <form onSubmit={handleSubmit} className="space-y-4">
      {error && (
        <div className="border-destructive/30 bg-destructive/10 text-destructive rounded-md border px-3 py-2 text-sm">
          {error}
        </div>
      )}

      <div className="space-y-1.5">
        <Label htmlFor="season-name">Nazwa sezonu *</Label>
        <Input
          id="season-name"
          value={name}
          onChange={(e) => {
            setName(e.target.value);
          }}
          required
          placeholder="np. Lato 2025"
        />
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div className="space-y-1.5">
          <Label htmlFor="start_date">Data początku *</Label>
          <Input
            id="start_date"
            type="date"
            value={startDate}
            onChange={(e) => {
              setStartDate(e.target.value);
            }}
            required
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="end_date">Data końca *</Label>
          <Input
            id="end_date"
            type="date"
            value={endDate}
            onChange={(e) => {
              setEndDate(e.target.value);
            }}
            required
          />
        </div>
      </div>

      <div className="flex gap-2">
        <Button type="submit" disabled={loading}>
          {loading ? "Zapisywanie..." : isEdit ? "Zapisz" : "Dodaj sezon"}
        </Button>
        {!isEdit && (
          <Button
            type="reset"
            variant="outline"
            onClick={() => {
              setName("");
              setStartDate("");
              setEndDate("");
            }}
          >
            Wyczyść
          </Button>
        )}
      </div>
    </form>
  );
}
