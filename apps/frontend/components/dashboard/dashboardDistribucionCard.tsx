"use client";

import Link from "next/link";
import {
  ChartPieSliceIcon,
  ArrowUpRightIcon,
  MoneyIcon,
  BankIcon,
} from "@phosphor-icons/react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";
import type {
  GastoProveedorAnalisis,
  SegmentoTipoAnalisis,
} from "@/types/analisis";
import { formatearMonedaDashboard } from "./dashboardUtils";

interface DashboardDistribucionCardProps {
  mesActualEtiqueta: string;
  proveedoresMes: GastoProveedorAnalisis[];
  metodosMes: SegmentoTipoAnalisis[];
  gastoTotalMes: number;
}

const PALETA_SEGMENTOS = [
  { barra: "bg-primary", punto: "bg-primary" },
  { barra: "bg-emerald-500", punto: "bg-emerald-500" },
  { barra: "bg-sky-500", punto: "bg-sky-500" },
  { barra: "bg-amber-500", punto: "bg-amber-500" },
];

export function DashboardDistribucionCard({
  mesActualEtiqueta,
  proveedoresMes,
  metodosMes,
  gastoTotalMes,
}: DashboardDistribucionCardProps) {
  const tieneDatos = gastoTotalMes > 0 && proveedoresMes.length > 0;

  const topProveedores = proveedoresMes.slice(0, 4);
  const restoProveedores = proveedoresMes.slice(4);
  const montoResto = restoProveedores.reduce((acc, p) => acc + p.total, 0);
  const pctResto = restoProveedores.reduce((acc, p) => acc + p.porcentaje, 0);

  return (
    <Card className="border-border/60 shadow-xs flex flex-col justify-between w-full max-w-full min-w-0">
      <div>
        <CardHeader className="flex flex-row items-start justify-between gap-3 border-b border-border/50 pb-4">
          <div className="flex flex-col gap-1 min-w-0">
            <div className="flex items-center gap-2">
              <div className="flex size-7 shrink-0 items-center justify-center rounded-md bg-emerald-500/10 text-emerald-600">
                <ChartPieSliceIcon className="size-4" weight="duotone" />
              </div>
              <CardTitle className="text-base font-semibold">
                Distribución del mes
              </CardTitle>
            </div>
            <CardDescription className="text-xs">
              Participación de los principales proveedores y tipos de pago en{" "}
              {mesActualEtiqueta.toLowerCase()}.
            </CardDescription>
          </div>

          <Button
            variant="ghost"
            size="xs"
            render={<Link href="/app/analisis/historial" />}
            className="gap-1 text-xs text-muted-foreground hover:text-primary shrink-0"
          >
            <span>Historial</span>
            <ArrowUpRightIcon className="size-3.5" weight="bold" />
          </Button>
        </CardHeader>

        <CardContent className="pt-5">
          {!tieneDatos ? (
            <div className="flex flex-col items-center justify-center py-12 text-center">
              <div className="flex size-12 items-center justify-center rounded-full bg-muted text-muted-foreground">
                <ChartPieSliceIcon className="size-6" weight="duotone" />
              </div>
              <p className="mt-3 text-sm font-semibold text-foreground">
                Sin gastos en {mesActualEtiqueta.toLowerCase()}
              </p>
              <p className="mt-1 max-w-xs text-xs text-muted-foreground">
                La distribución mensual se mostrará conforme se registren gastos
                en el periodo actual.
              </p>
            </div>
          ) : (
            <div className="flex flex-col gap-4">
              {/* Barra apilada proporcional */}
              <div className="flex h-3 w-full overflow-hidden rounded-full bg-muted gap-0.5">
                {topProveedores.map((p, idx) => {
                  const color =
                    PALETA_SEGMENTOS[idx % PALETA_SEGMENTOS.length];
                  return (
                    <Tooltip key={p.proveedorId}>
                      <TooltipTrigger
                        render={
                          <button
                            type="button"
                            aria-label={`${p.proveedorNombre}: ${p.porcentaje.toFixed(1)}%`}
                            style={{ width: `${Math.max(3, p.porcentaje)}%` }}
                            className={cn(
                              "h-full transition-opacity hover:opacity-85 cursor-pointer",
                              color.barra,
                            )}
                          />
                        }
                      />
                      <TooltipContent side="top" className="text-xs">
                        <span className="font-semibold">
                          {p.proveedorNombre}:
                        </span>{" "}
                        {formatearMonedaDashboard(p.total)} (
                        {p.porcentaje.toFixed(1)}%)
                      </TooltipContent>
                    </Tooltip>
                  );
                })}
                {montoResto > 0 && (
                  <div
                    style={{ width: `${Math.max(3, pctResto)}%` }}
                    className="h-full bg-muted-foreground/35"
                    title={`Otros proveedores: ${pctResto.toFixed(1)}%`}
                  />
                )}
              </div>

              {/* Lista resumida de principales destinos */}
              <div className="flex flex-col gap-2.5">
                {topProveedores.map((p, idx) => {
                  const color =
                    PALETA_SEGMENTOS[idx % PALETA_SEGMENTOS.length];
                  return (
                    <div
                      key={p.proveedorId}
                      className="flex items-center justify-between gap-2 text-xs"
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <span
                          className={cn(
                            "size-2.5 rounded-full shrink-0",
                            color.punto,
                          )}
                        />
                        <span
                          className="truncate font-medium text-foreground"
                          title={p.proveedorNombre}
                        >
                          {p.proveedorNombre}
                        </span>
                      </div>

                      <div className="flex items-center gap-2 shrink-0 tabular-nums">
                        <span className="font-semibold text-foreground">
                          {formatearMonedaDashboard(p.total)}
                        </span>
                        <span className="w-11 text-right text-[11px] text-muted-foreground">
                          {p.porcentaje.toFixed(1)}%
                        </span>
                      </div>
                    </div>
                  );
                })}

                {montoResto > 0 && (
                  <div className="flex items-center justify-between gap-2 text-xs text-muted-foreground">
                    <div className="flex items-center gap-2">
                      <span className="size-2.5 rounded-full bg-muted-foreground/35 shrink-0" />
                      <span>
                        Otros ({restoProveedores.length}{" "}
                        {restoProveedores.length === 1
                          ? "proveedor"
                          : "proveedores"}
                        )
                      </span>
                    </div>
                    <div className="flex items-center gap-2 tabular-nums">
                      <span className="font-medium text-foreground">
                        {formatearMonedaDashboard(montoResto)}
                      </span>
                      <span className="w-11 text-right text-[11px]">
                        {pctResto.toFixed(1)}%
                      </span>
                    </div>
                  </div>
                )}
              </div>

              {/* Resumen compacto por tipo/método de pago */}
              {metodosMes.length > 0 && (
                <div className="grid grid-cols-2 gap-2 pt-3 border-t border-border/50">
                  {metodosMes.map((m) => (
                    <div
                      key={m.id}
                      className="flex items-center justify-between gap-2 rounded-lg border border-border/50 bg-muted/25 px-2.5 py-2 text-xs"
                    >
                      <div className="flex items-center gap-1.5 min-w-0">
                        {m.id === "efectivo" ? (
                          <MoneyIcon
                            className="size-3.5 text-emerald-600 shrink-0"
                            weight="duotone"
                          />
                        ) : (
                          <BankIcon
                            className="size-3.5 text-primary shrink-0"
                            weight="duotone"
                          />
                        )}
                        <span className="truncate font-medium text-foreground">
                          {m.id === "efectivo" ? "Efectivo" : "Transferencia"}
                        </span>
                      </div>
                      <span className="font-semibold text-muted-foreground tabular-nums shrink-0">
                        {m.porcentaje.toFixed(0)}%
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </CardContent>
      </div>
    </Card>
  );
}
