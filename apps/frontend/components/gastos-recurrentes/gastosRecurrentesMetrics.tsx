"use client";

import {
  RepeatIcon,
  CalendarBlankIcon,
  CurrencyDollarIcon,
  CheckCircleIcon,
  WarningCircleIcon,
} from "@phosphor-icons/react";
import { Card, CardContent } from "@/components/ui/card";
import {
  evaluarVencimiento,
  formatearMonedaServicio,
} from "@/components/servicios/serviciosUtils";
import type { GastoRecurrente } from "@/types/gastoRecurrente";

interface GastosRecurrentesMetricsProps {
  gastos: GastoRecurrente[];
}

export function GastosRecurrentesMetrics({
  gastos,
}: GastosRecurrentesMetricsProps) {
  const total = gastos.length;
  const activos = gastos.filter((g) => g.isActive).length;
  const inactivos = total - activos;

  let vencidos = 0;
  let proximos = 0;

  for (const g of gastos) {
    const { estado } = evaluarVencimiento(g.nextDueDate, g.isActive);
    if (estado === "vencido") vencidos += 1;
    if (estado === "proximo") proximos += 1;
  }

  const alertasVencimiento = vencidos + proximos;
  const totalEstimadoActivo = gastos
    .filter((g) => g.isActive)
    .reduce((acc, g) => acc + g.estimatedAmount, 0);

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
      <Card size="sm" className="relative overflow-hidden border-border/60">
        <div className="absolute top-0 left-0 right-0 h-1 bg-primary" />
        <CardContent className="p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
              Gastos Activos
            </span>
            <div className="flex size-9 items-center justify-center rounded-lg bg-primary/10 text-primary ring-1 ring-primary/20">
              <RepeatIcon className="size-5" weight="duotone" />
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
                ? "Sin gastos programados"
                : inactivos === 0
                  ? "100% en programación activa"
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
                <span className="text-destructive font-medium">
                  {vencidos} vencido{vencidos > 1 ? "s" : ""}
                </span>
              </>
            ) : (
              <>
                <CheckCircleIcon
                  className="size-3.5 text-emerald-600"
                  weight="fill"
                />
                <span>Sin pagos vencidos</span>
              </>
            )}
          </div>
        </CardContent>
      </Card>

      <Card size="sm" className="relative overflow-hidden border-border/60">
        <div className="absolute top-0 left-0 right-0 h-1 bg-emerald-500" />
        <CardContent className="p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
              Importe Estimado Activo
            </span>
            <div className="flex size-9 items-center justify-center rounded-lg bg-emerald-500/10 text-emerald-600 ring-1 ring-emerald-500/20">
              <CurrencyDollarIcon className="size-5" weight="duotone" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-2xl font-bold tracking-tight text-foreground">
              {formatearMonedaServicio(totalEstimadoActivo)}
            </span>
          </div>
          <div className="mt-2.5 flex items-center gap-1.5 text-xs text-muted-foreground">
            <span>Suma de programaciones activas</span>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
