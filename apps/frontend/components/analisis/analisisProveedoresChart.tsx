"use client";

import { useState } from "react";
import { StorefrontIcon, FunnelSimpleIcon } from "@phosphor-icons/react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";
import type { GastoProveedorAnalisis } from "@/types/analisis";
import {
  formatearMonedaAnalisis,
  formatearPorcentaje,
} from "./analisisUtils";

interface AnalisisProveedoresChartProps {
  proveedores: GastoProveedorAnalisis[];
  proveedorFiltradoId: string;
  onSeleccionarProveedor: (proveedorId: string) => void;
}

const LIMITE_INICIAL = 6;

export function AnalisisProveedoresChart({
  proveedores,
  proveedorFiltradoId,
  onSeleccionarProveedor,
}: AnalisisProveedoresChartProps) {
  const [verTodos, setVerTodos] = useState(false);

  const hayMas = proveedores.length > LIMITE_INICIAL;
  const visibles = verTodos
    ? proveedores
    : proveedores.slice(0, LIMITE_INICIAL);
  const ocultos = verTodos ? [] : proveedores.slice(LIMITE_INICIAL);
  const totalOcultos = ocultos.reduce((acc, p) => acc + p.total, 0);
  const pctOcultos = ocultos.reduce((acc, p) => acc + p.porcentaje, 0);

  return (
    <Card className="border-border/60 shadow-xs flex flex-col justify-between w-full max-w-full min-w-0">
      <div>
        <CardHeader className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between border-b border-border/50 pb-4">
          <div className="flex flex-col gap-1 min-w-0">
            <div className="flex items-center gap-2">
              <div className="flex size-7 shrink-0 items-center justify-center rounded-md bg-amber-500/10 text-amber-600">
                <StorefrontIcon className="size-4" weight="duotone" />
              </div>
              <CardTitle className="text-base font-semibold">
                Gastos por proveedor
              </CardTitle>
            </div>
            <CardDescription className="text-xs">
              {proveedores.length > 0
                ? `Comparativa de importes acumulados entre ${proveedores.length} ${proveedores.length === 1 ? "proveedor" : "proveedores"} en el periodo.`
                : "Importes acumulados por proveedor para identificar mayor concentración de gasto."}
            </CardDescription>
          </div>

          {proveedorFiltradoId !== "todos" && (
            <Button
              type="button"
              variant="outline"
              size="xs"
              onClick={() => onSeleccionarProveedor("todos")}
              className="gap-1 shrink-0 self-start"
            >
              <FunnelSimpleIcon className="size-3" weight="bold" />
              Ver todos
            </Button>
          )}
        </CardHeader>

        <CardContent className="pt-5">
          {proveedores.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-10 text-center">
              <div className="flex size-12 items-center justify-center rounded-full bg-muted text-muted-foreground">
                <StorefrontIcon className="size-6" weight="duotone" />
              </div>
              <p className="mt-3 text-sm font-semibold text-foreground">
                Sin gastos por proveedor
              </p>
              <p className="mt-1 max-w-xs text-xs text-muted-foreground">
                No hay proveedores con tickets registrados para el periodo y
                filtros seleccionados.
              </p>
            </div>
          ) : (
            <div className="flex flex-col gap-3">
              {visibles.map((prov, index) => {
                const seleccionado =
                  proveedorFiltradoId !== "todos" &&
                  proveedorFiltradoId === prov.proveedorId;
                const pctPagadoBarra =
                  prov.total > 0 ? (prov.pagado / prov.total) * 100 : 0;
                const puedeFiltrar = prov.proveedorId !== "__desconocido__";

                return (
                  <Tooltip key={prov.proveedorId}>
                    <TooltipTrigger
                      render={
                        <button
                          type="button"
                          onClick={() => {
                            if (!puedeFiltrar) return;
                            onSeleccionarProveedor(
                              seleccionado ? "todos" : prov.proveedorId,
                            );
                          }}
                          className={cn(
                            "group flex flex-col gap-1.5 rounded-lg border p-2.5 text-left transition-all w-full",
                            puedeFiltrar ? "cursor-pointer" : "cursor-default",
                            seleccionado
                              ? "border-primary/50 bg-primary/5 ring-1 ring-primary/20"
                              : "border-transparent hover:border-border/70 hover:bg-muted/40",
                          )}
                        />
                      }
                    >
                      <div className="flex items-center justify-between gap-2 w-full min-w-0">
                        <div className="flex items-center gap-2 min-w-0">
                          <span className="w-5 text-[11px] font-bold text-muted-foreground tabular-nums shrink-0">
                            #{index + 1}
                          </span>
                          <Avatar className="size-6 shrink-0">
                            <AvatarFallback className="bg-primary/10 text-[10px] font-semibold text-primary">
                              {prov.proveedorNombre.charAt(0).toUpperCase()}
                            </AvatarFallback>
                          </Avatar>
                          <span className="truncate text-xs font-semibold text-foreground group-hover:text-primary transition-colors">
                            {prov.proveedorNombre}
                          </span>
                          <span className="text-[11px] text-muted-foreground shrink-0">
                            ({prov.cantidad})
                          </span>
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          <span className="text-xs font-bold tracking-tight text-foreground tabular-nums">
                            {formatearMonedaAnalisis(prov.total)}
                          </span>
                          <Badge
                            variant="secondary"
                            className="px-1.5 py-0 text-[10px] font-semibold tabular-nums"
                          >
                            {formatearPorcentaje(prov.porcentaje)}
                          </Badge>
                        </div>
                      </div>

                      <div className="h-2 w-full overflow-hidden rounded-full bg-muted/80">
                        <div
                          className="flex h-full overflow-hidden rounded-full transition-all duration-300"
                          style={{
                            width: `${Math.max(4, prov.proporcionSobreLider)}%`,
                          }}
                        >
                          <div
                            className="h-full bg-primary"
                            style={{ width: `${pctPagadoBarra}%` }}
                          />
                          {prov.pendiente > 0 && (
                            <div
                              className="h-full bg-amber-400 dark:bg-amber-500"
                              style={{ width: `${100 - pctPagadoBarra}%` }}
                            />
                          )}
                        </div>
                      </div>
                    </TooltipTrigger>

                    <TooltipContent side="top" className="max-w-xs p-2.5">
                      <div className="flex flex-col gap-1 text-xs">
                        <span className="font-semibold">
                          {prov.proveedorNombre}
                        </span>
                        <div className="flex justify-between gap-4">
                          <span className="opacity-80">Gasto acumulado:</span>
                          <span className="font-bold tabular-nums">
                            {formatearMonedaAnalisis(prov.total)} (
                            {formatearPorcentaje(prov.porcentaje)})
                          </span>
                        </div>
                        <div className="flex justify-between gap-4 text-[11px] opacity-85">
                          <span>Registros / promedio:</span>
                          <span className="tabular-nums">
                            {prov.cantidad}{" "}
                            {prov.cantidad === 1 ? "ticket" : "tickets"} ·{" "}
                            {formatearMonedaAnalisis(prov.promedio)}
                          </span>
                        </div>
                        <div className="flex justify-between gap-3 pt-1 border-t border-background/15 text-[11px] opacity-85">
                          <span>
                            Pagado: {formatearMonedaAnalisis(prov.pagado)}
                          </span>
                          {prov.pendiente > 0 && (
                            <span>
                              Pend.: {formatearMonedaAnalisis(prov.pendiente)}
                            </span>
                          )}
                        </div>
                        {puedeFiltrar && (
                          <span className="pt-0.5 text-[10px] opacity-70">
                            {seleccionado
                              ? "Clic para quitar filtro de proveedor"
                              : "Clic para filtrar análisis por este proveedor"}
                          </span>
                        )}
                      </div>
                    </TooltipContent>
                  </Tooltip>
                );
              })}

              {ocultos.length > 0 && (
                <div className="flex items-center justify-between rounded-lg bg-muted/35 px-3 py-2 text-xs text-muted-foreground">
                  <span>
                    Otros {ocultos.length}{" "}
                    {ocultos.length === 1 ? "proveedor" : "proveedores"}
                  </span>
                  <span className="font-semibold text-foreground tabular-nums">
                    {formatearMonedaAnalisis(totalOcultos)} (
                    {formatearPorcentaje(pctOcultos)})
                  </span>
                </div>
              )}
            </div>
          )}
        </CardContent>
      </div>

      {hayMas && (
        <div className="px-4 pb-4 pt-1 flex justify-end">
          <Button
            type="button"
            variant="ghost"
            size="xs"
            onClick={() => setVerTodos((prev) => !prev)}
            className="text-xs text-primary hover:text-primary"
          >
            {verTodos
              ? `Mostrar top ${LIMITE_INICIAL}`
              : `Ver los ${proveedores.length} proveedores`}
          </Button>
        </div>
      )}
    </Card>
  );
}
