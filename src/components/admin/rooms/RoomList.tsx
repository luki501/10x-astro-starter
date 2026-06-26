import * as React from "react";
import type { RoomWithType } from "@/types";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Pencil } from "lucide-react";

interface Props {
  rooms: RoomWithType[];
}

export function RoomList({ rooms }: Props) {
  if (rooms.length === 0) {
    return <p className="text-muted-foreground text-sm">Brak pokoi. Dodaj pierwszy.</p>;
  }

  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Numer</TableHead>
          <TableHead>Nazwa</TableHead>
          <TableHead>Typ</TableHead>
          <TableHead>Piętro</TableHead>
          <TableHead>Status</TableHead>
          <TableHead className="w-16">Akcje</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {rooms.map((r) => (
          <TableRow key={r.id}>
            <TableCell className="font-medium">{r.number}</TableCell>
            <TableCell>{r.name ?? <span className="text-muted-foreground">—</span>}</TableCell>
            <TableCell>{r.room_type.name}</TableCell>
            <TableCell>{r.floor !== null ? `${r.floor}` : <span className="text-muted-foreground">—</span>}</TableCell>
            <TableCell>
              <Badge variant={r.is_active ? "success" : "muted"}>{r.is_active ? "Aktywny" : "Nieaktywny"}</Badge>
            </TableCell>
            <TableCell>
              <Button variant="ghost" size="icon" asChild>
                <a href={`/admin/pokoje/${r.id}`}>
                  <Pencil className="size-4" />
                </a>
              </Button>
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}
