"use client";

import {
  WrenchIcon,
  CalendarBlankIcon,
  BellRingingIcon,
  CheckCircleIcon,
  WarningCircleIcon,
} from "@phosphor-icons/react";
import { Card, CardContent } from "@/components/ui/card";
import { evaluarVencimiento } from "./serviciosUtils";
import type { Servicio } from "@/types/servicio";

interface ServiciosMetricsProps {
  servicios: Servicio[];
}

export function ServiciosMetrics({ servicios }: ServiciosMetricsProps) {
  const total = servicios.length;
  const activos = servicios.filter((s) => s.isActive).length;
  const inactivos = total - activos;

  let vencidos = 0;
  let proximos = 0;

  for (const s of servicios) {
    const { estado } = evaluarVencimiento(s.nextDueDate, s.isActive);
    if (estado === "vencido") vencidos += 1;
    if (estado === "proximo") proximos += 1;
  }

  const alertasVencimiento = vencidos + proximos;
  const conRecordatorio = servicios.filter(
    (s) => s.isActive && s.reminderEnabled,
  ).length;
  const conMontoFijo = servicios.filter(
    (s) => s.isActive && s.amount !== null && s.amount !== undefined,
  ).length;

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
      <Card size="sm" className="relative overflow-hidden border-border/60">
        <div className="absolute top-0 left-0 right-0 h-1 bg-primary" />
        <CardContent className="p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
              Servicios Activos
            </span>
            <div className="flex size-9 items-center justify-center rounded-lg bg-primary/10 text-primary ring-1 ring-primary/20">
              <WrenchIcon className="size-5" weight="duotone" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-2xl font-bold tracking-tight text-foreground">
              {activos}
            </span>
            <span className="text-xs font-medium text-muted-foreground">
              / {total} totales
            </span>
          </div>
          <div className="mt-2.5 flex items-center gap-1.5 text-xs text-muted-foreground">
            <CheckCircleIcon
              className="size-3.5 text-emerald-600"
              weight="fill"
            />
            <span>
              {total === 0
                ? "Sin servicios registrados"
                : inactivos === 0
                  ? "100% en catálogo activo"
                  : `${inactivos} inactivo${inactivos > 1 ? "s" : ""}`}
            </span>
          </div>
        </CardContent>
      </Card>

      <Card size="sm" className="relative overflow-hidden border-border/60">
        <div className="absolute top-0 left-0 right-0 h-1 bg-amber-500" />
        <CardContent className="p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
              Próximos Vencimientos
            </span>
            <div className="flex size-9 items-center justify-center rounded-lg bg-amber-500/10 text-amber-600 ring-1 ring-amber-500/20">
              <CalendarBlankIcon className="size-5" weight="duotone" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-2xl font-bold tracking-tight text-foreground">
              {alertasVencimiento}
            </span>
            <span className="text-xs font-medium text-muted-foreground">
              en 7 días o menos
            </span>
          </div>
          <div className="mt-2.5 flex items-center gap-1.5 text-xs text-muted-foreground">
            {vencidos > 0 ? (
              <>
                <WarningCircleIcon
                  className="size-3.5 text-destructive"
                  weight="fill"
                />
                <span className="font-medium text-destructive">
                  {vencidos} vencido{vencidos > 1 ? "s" : ""}
                  {proximos > 0 ? ` · ${proximos} próximo${proximos > 1 ? "s" : ""}` : ""}
                </span>
              </>
            ) : proximos > 0 ? (
              <>
                <WarningCircleIcon
                  className="size-3.5 text-amber-600"
                  weight="fill"
                />
                <span className="font-medium text-amber-700 dark:text-amber-400">
                  {proximos} servicio{proximos > 1 ? "s" : ""} por vencer pronto
                </span>
              </>
            ) : (
              <>
                <CheckCircleIcon
                  className="size-3.5 text-emerald-600"
                  weight="fill"
                />
                <span className="text-emerald-700 dark:text-emerald-400">
                  Sin vencimientos urgentes
                </span>
              </>
            )}
          </div>
        </CardContent>
      </Card>

      <Card
        size="sm"
        className="relative overflow-hidden border-border/60 sm:col-span-2 lg:col-span-1"
      >
        <div className="absolute top-0 left-0 right-0 h-1 bg-sky-500" />
        <CardContent className="p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
              Recordatorios Activos
            </span>
            <div className="flex size-9 items-center justify-center rounded-lg bg-sky-500/10 text-sky-600 ring-1 ring-sky-500/20">
              <BellRingingIcon className="size-5" weight="duotone" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-2xl font-bold tracking-tight text-foreground">
              {conRecordatorio}
            </span>
            <span className="text-xs font-medium text-muted-foreground">
              con aviso previo
            </span>
          </div>
          <div className="mt-2.5 flex items-center gap-1.5 text-xs text-muted-foreground">
            <span className="inline-block size-1.5 rounded-full bg-sky-500" />
            <span>
              {conMontoFijo} servicio{conMontoFijo === 1 ? "" : "s"} activo
              {conMontoFijo === 1 ? "" : "s"} con importe fijo
            </span>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
