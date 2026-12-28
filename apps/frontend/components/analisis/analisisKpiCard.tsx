"use client";

import type { ElementType, ReactNode } from "react";
import {
  TrendUpIcon,
  TrendDownIcon,
  MinusIcon,
} from "@phosphor-icons/react";
import { Card, CardContent } from "@/components/ui/card";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";
import { formatearVariacionPct } from "./analisisUtils";

export interface VariacionKpiBadge {
  porcentaje: number;
  diferenciaTexto: string;
  etiquetaReferencia: string;
}

interface AnalisisKpiCardProps {
  titulo: string;
  valor: string;
  subvalor?: string | null;
  valorTooltip?: string;
  detalle: ReactNode;
  icono: ElementType;
  acentoClase: string;
  iconoClase: string;
  variacion?: VariacionKpiBadge | null;
}

export function AnalisisKpiCard({
  titulo,
  valor,
  subvalor,
  valorTooltip,
  detalle,
  icono: Icono,
  acentoClase,
  iconoClase,
  variacion,
}: AnalisisKpiCardProps) {
  const esAumento = (variacion?.porcentaje ?? 0) > 0.05;
  const esDisminucion = (variacion?.porcentaje ?? 0) < -0.05;

  return (
    <Card size="sm" className="relative overflow-hidden border-border/60">
      <div className={cn("absolute top-0 left-0 right-0 h-1", acentoClase)} />
      <CardContent className="p-5">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-medium uppercase tracking-wider text-muted-foreground truncate">
            {titulo}
          </span>
          <div
            className={cn(
              "flex size-9 shrink-0 items-center justify-center rounded-lg ring-1",
              iconoClase,
            )}
          >
            <Icono className="size-5" weight="duotone" />
          </div>
        </div>

        <div className="mt-3 flex flex-wrap items-baseline gap-2 min-w-0">
          <span
            className="text-2xl font-bold tracking-tight text-foreground truncate max-w-full"
            title={valorTooltip ?? valor}
          >
            {valor}
          </span>

          {subvalor && (
            <span className="text-xs font-medium text-muted-foreground truncate">
              {subvalor}
            </span>
          )}

          {variacion && (
            <Tooltip>
              <TooltipTrigger
                render={
                  <button
                    type="button"
                    className={cn(
                      "inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold transition-colors cursor-help",
                      esAumento
                        ? "bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300"
                        : esDisminucion
                          ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-400"
                          : "bg-muted text-muted-foreground",
                    )}
                  />
                }
              >
                {esAumento ? (
                  <TrendUpIcon className="size-3 shrink-0" weight="bold" />
                ) : esDisminucion ? (
                  <TrendDownIcon className="size-3 shrink-0" weight="bold" />
                ) : (
                  <MinusIcon className="size-3 shrink-0" weight="bold" />
                )}
                <span>{formatearVariacionPct(variacion.porcentaje)}</span>
              </TooltipTrigger>
              <TooltipContent side="top" className="max-w-xs">
                <div className="flex flex-col gap-0.5">
                  <span className="font-semibold">
                    {variacion.diferenciaTexto} (
                    {formatearVariacionPct(variacion.porcentaje)})
                  </span>
                  <span className="opacity-80">
                    Comparado contra {variacion.etiquetaReferencia}
                  </span>
                </div>
              </TooltipContent>
            </Tooltip>
          )}
        </div>

        <div className="mt-2.5 flex items-center gap-1.5 text-xs text-muted-foreground min-w-0">
          {detalle}
        </div>
      </CardContent>
    </Card>
  );
}
