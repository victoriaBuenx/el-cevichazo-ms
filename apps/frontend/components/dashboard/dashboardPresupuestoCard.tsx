"use client";

import { WalletIcon } from "@phosphor-icons/react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { cn } from "@/lib/utils";
import type { ResumenPresupuestoDashboard } from "@/types/dashboard";
import { formatearMonedaDashboard } from "./dashboardUtils";

interface DashboardPresupuestoCardProps {
  presupuesto: ResumenPresupuestoDashboard;
  mesActualEtiqueta: string;
}

/**
 * Representación visual de Presupuesto vs. gasto real.
 * Solo se renderiza cuando existe información presupuestal configurada en el sistema.
 */
export function DashboardPresupuestoCard({
  presupuesto,
  mesActualEtiqueta,
}: DashboardPresupuestoCardProps) {
  const pctBarra = Math.min(100, Math.max(0, presupuesto.porcentajeUtilizado));
  const excedido = presupuesto.porcentajeUtilizado > 100;
  const alerta = !excedido && presupuesto.porcentajeUtilizado >= 85;

  return (
    <Card className="border-border/60 shadow-xs w-full max-w-full">
      <CardHeader className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between pb-3">
        <div className="flex items-center gap-2">
          <div className="flex size-7 shrink-0 items-center justify-center rounded-md bg-sky-500/10 text-sky-600">
            <WalletIcon className="size-4" weight="duotone" />
          </div>
          <div>
            <CardTitle className="text-sm font-semibold">
              Presupuesto vs. gasto real ({mesActualEtiqueta})
            </CardTitle>
            <CardDescription className="text-xs">
              Seguimiento del presupuesto mensual frente al gasto registrado.
            </CardDescription>
          </div>
        </div>

        <span
          className={cn(
            "text-xs font-semibold tabular-nums",
            excedido
              ? "text-destructive"
              : alerta
                ? "text-amber-600 dark:text-amber-400"
                : "text-emerald-600 dark:text-emerald-400",
          )}
        >
          {presupuesto.porcentajeUtilizado.toFixed(1)}% utilizado
        </span>
      </CardHeader>

      <CardContent className="flex flex-col gap-3">
        <div className="h-3 w-full overflow-hidden rounded-full bg-muted">
          <div
            className={cn(
              "h-full rounded-full transition-all duration-300",
              excedido
                ? "bg-destructive"
                : alerta
                  ? "bg-amber-500"
                  : "bg-sky-500",
            )}
            style={{ width: `${pctBarra}%` }}
          />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-muted-foreground">
          <span>
            Gastado:{" "}
            <strong className="text-foreground tabular-nums">
              {formatearMonedaDashboard(presupuesto.gastoRealMes)}
            </strong>
          </span>
          <span>
            Presupuesto:{" "}
            <strong className="text-foreground tabular-nums">
              {formatearMonedaDashboard(presupuesto.presupuestoMensual)}
            </strong>
          </span>
          <span>
            {excedido ? "Excedente: " : "Disponible: "}
            <strong
              className={cn(
                "tabular-nums",
                excedido ? "text-destructive" : "text-foreground",
              )}
            >
              {formatearMonedaDashboard(Math.abs(presupuesto.montoDisponible))}
            </strong>
          </span>
        </div>
      </CardContent>
    </Card>
  );
}
