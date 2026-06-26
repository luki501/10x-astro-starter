import * as React from "react";
import type { RoomType } from "@/types";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Pencil, Trash2 } from "lucide-react";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";

interface Props {
  roomTypes: RoomType[];
}

export function RoomTypeList({ roomTypes }: Props) {
  const [deleting, setDeleting] = React.useState<string | null>(null);

  async function handleDelete(id: string) {
    setDeleting(id);
    try {
      const res = await fetch(`/api/admin/typy-pokoi/${id}`, { method: "DELETE" });
      if (res.ok) {
        window.location.reload();
      } else {
        const data = (await res.json()) as { error: string };
        alert(data.error);
      }
    } finally {
      setDeleting(null);
    }
  }

  if (roomTypes.length === 0) {
    return <p className="text-muted-foreground text-sm">Brak typów pokoi. Dodaj pierwszy.</p>;
  }

  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Nazwa</TableHead>
          <TableHead>Slug</TableHead>
          <TableHead>Max gości</TableHead>
          <TableHead>Udogodnienia</TableHead>
          <TableHead className="w-24">Akcje</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {roomTypes.map((rt) => (
          <TableRow key={rt.id}>
            <TableCell className="font-medium">{rt.name}</TableCell>
            <TableCell className="text-muted-foreground font-mono text-xs">{rt.slug}</TableCell>
            <TableCell>{rt.max_guests}</TableCell>
            <TableCell>
              <div className="flex flex-wrap gap-1">
                {rt.amenities.slice(0, 3).map((a) => (
                  <Badge key={a} variant="secondary" className="text-xs">
                    {a}
                  </Badge>
                ))}
                {rt.amenities.length > 3 && (
                  <Badge variant="outline" className="text-xs">
                    +{rt.amenities.length - 3}
                  </Badge>
                )}
              </div>
            </TableCell>
            <TableCell>
              <div className="flex items-center gap-1">
                <Button variant="ghost" size="icon" asChild>
                  <a href={`/admin/pokoje/typy/${rt.id}`}>
                    <Pencil className="size-4" />
                  </a>
                </Button>
                <AlertDialog>
                  <AlertDialogTrigger asChild>
                    <Button variant="ghost" size="icon" disabled={deleting === rt.id}>
                      <Trash2 className="text-destructive size-4" />
                    </Button>
                  </AlertDialogTrigger>
                  <AlertDialogContent>
                    <AlertDialogHeader>
                      <AlertDialogTitle>Usuń typ pokoju</AlertDialogTitle>
                      <AlertDialogDescription>
                        Czy na pewno chcesz usunąć typ &bdquo;{rt.name}&rdquo;? Tej akcji nie można cofnąć.
                      </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                      <AlertDialogCancel>Anuluj</AlertDialogCancel>
                      <AlertDialogAction
                        className="bg-destructive hover:bg-destructive/90 text-white"
                        onClick={() => {
                          void handleDelete(rt.id);
                        }}
                      >
                        Usuń
                      </AlertDialogAction>
                    </AlertDialogFooter>
                  </AlertDialogContent>
                </AlertDialog>
              </div>
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}
