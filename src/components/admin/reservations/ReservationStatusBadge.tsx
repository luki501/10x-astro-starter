import * as React from "react";
import type { ReservationStatus } from "@/types";
import { Badge } from "@/components/ui/badge";

const config: Record<ReservationStatus, { label: string; variant: "default" | "destructive" | "muted" | "success" }> = {
  potwierdzona: { label: "Potwierdzona", variant: "default" },
  anulowana: { label: "Anulowana", variant: "destructive" },
  zakonczona: { label: "Zakończona", variant: "muted" },
};

interface Props {
  status: ReservationStatus;
}

export function ReservationStatusBadge({ status }: Props) {
  const { label, variant } = config[status];
  return <Badge variant={variant}>{label}</Badge>;
}
