import * as React from "react";
import type { ReservationWithDetails } from "@/types";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { ReservationStatusBadge } from "./ReservationStatusBadge";
import { Button } from "@/components/ui/button";
import { Eye } from "lucide-react";

interface Props {
  reservations: ReservationWithDetails[];
}

export function ReservationList({ reservations }: Props) {
  if (reservations.length === 0) {
    return <p className="text-muted-foreground text-sm">Brak rezerwacji.</p>;
  }

  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Gość</TableHead>
          <TableHead>Pokój</TableHead>
          <TableHead>Zameldowanie</TableHead>
          <TableHead>Wymeldowanie</TableHead>
          <TableHead>Noce</TableHead>
          <TableHead>Gości</TableHead>
          <TableHead>Cena</TableHead>
          <TableHead>Status</TableHead>
          <TableHead className="w-12" />
        </TableRow>
      </TableHeader>
      <TableBody>
        {reservations.map((r) => {
          const nights = Math.round(
            (new Date(r.check_out_date).getTime() - new Date(r.check_in_date).getTime()) / 86_400_000,
          );
          return (
            <TableRow key={r.id}>
              <TableCell className="font-medium">
                {r.guest.first_name} {r.guest.last_name}
                {r.guest.phone && <span className="text-muted-foreground block text-xs">{r.guest.phone}</span>}
              </TableCell>
              <TableCell>
                Pokój {r.room.number}
                <span className="text-muted-foreground block text-xs">{r.room.room_type.name}</span>
              </TableCell>
              <TableCell>{r.check_in_date}</TableCell>
              <TableCell>{r.check_out_date}</TableCell>
              <TableCell>{nights}</TableCell>
              <TableCell>{r.guest_count}</TableCell>
              <TableCell>{r.total_price !== null ? `${r.total_price.toFixed(0)} zł` : "—"}</TableCell>
              <TableCell>
                <ReservationStatusBadge status={r.status} />
              </TableCell>
              <TableCell>
                <Button variant="ghost" size="icon" asChild>
                  <a href={`/admin/rezerwacje/${r.id}`}>
                    <Eye className="size-4" />
                  </a>
                </Button>
              </TableCell>
            </TableRow>
          );
        })}
      </TableBody>
    </Table>
  );
}
