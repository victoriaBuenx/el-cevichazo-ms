"use client";

import {
  ClockCounterClockwiseIcon,
  CurrencyDollarIcon,
  ArrowsCounterClockwiseIcon,
  PaperclipIcon,
  CheckCircleIcon,
} from "@phosphor-icons/react";
import { Card, CardContent } from "@/components/ui/card";
import type { RegistroHistorial } from "@/types/historial";
import { contarComprobantes, formatearMonedaHistorial } from "./historialUtils";

interface HistorialMetricsProps {
  registrosFiltrados: RegistroHistorial[];
  totalGeneral: number;
}

export function HistorialMetrics({
  registrosFiltrados,
  totalGeneral,
}: HistorialMetricsProps) {
  const tickets = registrosFiltrados.filter((r) => r.tipoGasto === "ticket");
  const servicios = registrosFiltrados.filter(
    (r) => r.tipoGasto === "servicio",
  );
  const recurrentes = registrosFiltrados.filter(
    (r) => r.tipoGasto === "recurrente",
  );

  const totalTickets = tickets.reduce((acc, r) => acc + (r.importe ?? 0), 0);
  const ticketsPagados = tickets.filter((r) => r.estadoPago === "pagado").length;
  const ticketsPendientes = tickets.length - ticketsPagados;

  const totalProgramados = [...servicios, ...recurrentes].reduce(
    (acc, r) => acc + (r.importe ?? 0),
    0,
  );

  const conComprobantes = registrosFiltrados.filter(
    (r) => contarComprobantes(r) > 0,
  ).length;
  const conTransferencia = registrosFiltrados.filter((r) =>
    Boolean(r.comprobanteTransferenciaUrl),
  ).length;

  return (
    <div className="grid grid-cols-2 gap-4 lg:grid-cols-4 w-full max-w-full">
      <Card size="sm" className="relative overflow-hidden border-border/60">
        <div className="absolute top-0 left-0 right-0 h-1 bg-primary" />
        <CardContent className="p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
              Registros
            </span>
            <div className="flex size-9 items-center justify-center rounded-lg bg-primary/10 text-primary ring-1 ring-primary/20">
              <ClockCounterClockwiseIcon className="size-5" weight="duotone" />
            </div>
          </div>

          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-2xl font-bold tracking-tight text-foreground">
              {registrosFiltrados.length}
            </span>
            <span className="text-xs font-medium text-muted-foreground">
              / {totalGeneral} totales
            </span>
          </div>

          <div className="mt-2.5 flex items-center gap-1.5 text-xs text-muted-foreground">
            <span className="truncate">
              {tickets.length} tickets · {servicios.length} serv. ·{" "}
              {recurrentes.length} rec.
            </span>
          </div>
        </CardContent>
      </Card>

      <Card size="sm" className="relative overflow-hidden border-border/60">
        <div className="absolute top-0 left-0 right-0 h-1 bg-emerald-500" />
        <CardContent className="p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
              Gasto en Tickets
            </span>
            <div className="flex size-9 items-center justify-center rounded-lg bg-emerald-500/10 text-emerald-600 ring-1 ring-emerald-500/20">
              <CurrencyDollarIcon className="size-5" weight="duotone" />
            </div>
          </div>

          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-2xl font-bold tracking-tight text-foreground">
              {formatearMonedaHistorial(totalTickets)}
            </span>
          </div>

          <div className="mt-2.5 flex items-center gap-1.5 text-xs text-muted-foreground">
            <CheckCircleIcon
              className="size-3.5 text-emerald-600 shrink-0"
              weight="fill"
            />
            <span className="truncate">
              {ticketsPagados} pagados · {ticketsPendientes} pendientes
            </span>
          </div>
        </CardContent>
      </Card>

      <Card size="sm" className="relative overflow-hidden border-border/60">
        <div className="absolute top-0 left-0 right-0 h-1 bg-sky-500" />
        <CardContent className="p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
              Importe Estimado
            </span>
            <div className="flex size-9 items-center justify-center rounded-lg bg-sky-500/10 text-sky-600 ring-1 ring-sky-500/20">
              <ArrowsCounterClockwiseIcon className="size-5" weight="duotone" />
            </div>
          </div>

          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-2xl font-bold tracking-tight text-foreground">
              {formatearMonedaHistorial(totalProgramados)}
            </span>
          </div>

          <div className="mt-2.5 flex items-center gap-1.5 text-xs text-muted-foreground">
            <span className="truncate">
              Servicios y gastos recurrentes
            </span>
          </div>
        </CardContent>
      </Card>

      <Card size="sm" className="relative overflow-hidden border-border/60">
        <div className="absolute top-0 left-0 right-0 h-1 bg-amber-500" />
        <CardContent className="p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
              Con Comprobantes
            </span>
            <div className="flex size-9 items-center justify-center rounded-lg bg-amber-500/10 text-amber-600 ring-1 ring-amber-500/20">
              <PaperclipIcon className="size-5" weight="duotone" />
            </div>
          </div>

          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-2xl font-bold tracking-tight text-foreground">
              {conComprobantes}
            </span>
            <span className="text-xs font-medium text-muted-foreground">
              / {tickets.length} tickets
            </span>
          </div>

          <div className="mt-2.5 flex items-center gap-1.5 text-xs text-muted-foreground">
            <span className="truncate">
              {conTransferencia === 0
                ? "Sin fichas SPEI adjuntas"
                : `${conTransferencia} con ficha SPEI`}
            </span>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
