"use client";

import { useState } from "react";
import {
  ChartDonutIcon,
  InfoIcon,
  MoneyIcon,
  BankIcon,
  CheckCircleIcon,
  HourglassHighIcon,
} from "@phosphor-icons/react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";
import type {
  DimensionTipoGasto,
  SegmentoTipoAnalisis,
} from "@/types/analisis";
import {
  formatearMonedaAnalisis,
  formatearMonedaCompacta,
  formatearPorcentaje,
} from "./analisisUtils";

interface AnalisisTipoChartProps {
  segmentos: SegmentoTipoAnalisis[];
  dimension: DimensionTipoGasto;
  onDimensionChange: (dimension: DimensionTipoGasto) => void;
  gastoTotal: number;
  cantidadTotal: number;
}

const DIMENSIONES: { id: DimensionTipoGasto; label: string }[] = [
  { id: "metodo_pago", label: "Método de pago" },
  { id: "estado_pago", label: "Estado de pago" },
];

function IconoSegmento({ id }: { id: string }) {
  if (id === "efectivo") {
    return (
      <MoneyIcon className="size-4 text-emerald-600 shrink-0" weight="duotone" />
    );
  }
  if (id === "transferencia") {
    return (
      <BankIcon className="size-4 text-indigo-600 dark:text-indigo-400 shrink-0" weight="duotone" />
    );
  }
  if (id === "pagado") {
    return (
      <CheckCircleIcon
        className="size-4 text-emerald-600 shrink-0"
        weight="duotone"
      />
    );
  }
  return (
    <HourglassHighIcon
      className="size-4 text-amber-600 shrink-0"
      weight="duotone"
    />
  );
}

export function AnalisisTipoChart({
  segmentos,
  dimension,
  onDimensionChange,
  gastoTotal,
  cantidadTotal,
}: AnalisisTipoChartProps) {
  const [activoId, setActivoId] = useState<string | null>(null);

  const tieneDatos = gastoTotal > 0 && cantidadTotal > 0;
  const segmentosConMonto = segmentos.filter((s) => s.total > 0);
  const segmentoDestacado =
    segmentos.find((s) => s.id === activoId) ?? null;

  const radio = 68;
  const circunferencia = 2 * Math.PI * radio;
  const separacion = segmentosConMonto.length > 1 ? 4 : 0;

  const arcos = segmentosConMonto.reduce<
    (SegmentoTipoAnalisis & { longitudVisible: number; offset: number })[]
  >((lista, seg) => {
    const ultimo = lista[lista.length - 1];
    const offset = ultimo
      ? ultimo.offset + (ultimo.porcentaje / 100) * circunferencia
      : 0;
    const longitudReal = (seg.porcentaje / 100) * circunferencia;
    const longitudVisible = Math.max(0, longitudReal - separacion);

    return [
      ...lista,
      {
        ...seg,
        longitudVisible,
        offset,
      },
    ];
  }, []);

  return (
    <Card className="border-border/60 shadow-xs flex flex-col justify-between w-full max-w-full min-w-0">
      <div>
        <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between border-b border-border/50 pb-4">
          <div className="flex flex-col gap-1 min-w-0">
            <div className="flex items-center gap-2">
              <div className="flex size-7 shrink-0 items-center justify-center rounded-md bg-emerald-500/10 text-emerald-600">
                <ChartDonutIcon className="size-4" weight="duotone" />
              </div>
              <CardTitle className="text-base font-semibold">
                Distribución por tipo de gasto
              </CardTitle>
            </div>
            <CardDescription className="text-xs">
              Proporción del gasto real según la clasificación de los tickets.
            </CardDescription>
          </div>

          <div
            role="group"
            aria-label="Clasificar distribución por"
            className="flex items-center rounded-lg bg-muted/50 p-0.5 border border-border/50 self-start shrink-0"
          >
            {DIMENSIONES.map((d) => {
              const activo = dimension === d.id;
              return (
                <button
                  key={d.id}
                  type="button"
                  onClick={() => onDimensionChange(d.id)}
                  className={cn(
                    "px-2.5 py-1 text-xs font-medium rounded-md transition-colors cursor-pointer",
                    activo
                      ? "bg-background text-foreground shadow-xs font-semibold"
                      : "text-muted-foreground hover:text-foreground",
                  )}
                >
                  {d.label}
                </button>
              );
            })}
          </div>
        </CardHeader>

        <CardContent className="pt-5">
          {!tieneDatos ? (
            <div className="flex flex-col items-center justify-center py-10 text-center">
              <div className="flex size-12 items-center justify-center rounded-full bg-muted text-muted-foreground">
                <ChartDonutIcon className="size-6" weight="duotone" />
              </div>
              <p className="mt-3 text-sm font-semibold text-foreground">
                Sin distribución disponible
              </p>
              <p className="mt-1 max-w-xs text-xs text-muted-foreground">
                No existen gastos registrados en el periodo seleccionado para
                calcular su distribución por tipo.
              </p>
            </div>
          ) : (
            <div className="flex flex-col items-center gap-6 sm:flex-row sm:items-center">
              {/* Gráfica de dona interactiva */}
              <div className="relative flex size-44 shrink-0 items-center justify-center">
                <svg
                  viewBox="0 0 192 192"
                  className="size-44 -rotate-90 overflow-visible"
                  role="img"
                  aria-label="Gráfica de distribución por tipo de gasto"
                >
                  <circle
                    cx="96"
                    cy="96"
                    r={radio}
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="22"
                    className="text-muted/60"
                  />
                  {arcos.map((arco) => {
                    const esActivo = activoId === arco.id;
                    const atenuado =
                      activoId !== null && activoId !== arco.id;

                    return (
                      <circle
                        key={arco.id}
                        cx="96"
                        cy="96"
                        r={radio}
                        fill="none"
                        stroke={arco.strokeColor}
                        strokeWidth={esActivo ? 26 : 22}
                        strokeLinecap="butt"
                        strokeDasharray={`${arco.longitudVisible} ${Math.max(0, circunferencia - arco.longitudVisible)}`}
                        strokeDashoffset={-arco.offset}
                        onMouseEnter={() => setActivoId(arco.id)}
                        onMouseLeave={() => setActivoId(null)}
                        className={cn(
                          "transition-all duration-200 cursor-pointer",
                          atenuado ? "opacity-40" : "opacity-100",
                        )}
                      />
                    );
                  })}
                </svg>

                <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center px-5 text-center">
                  <span className="text-[10px] font-medium uppercase tracking-wider text-muted-foreground truncate max-w-full">
                    {segmentoDestacado ? segmentoDestacado.label : "Total"}
                  </span>
                  <span className="mt-0.5 text-base font-bold tracking-tight text-foreground tabular-nums">
                    {segmentoDestacado
                      ? formatearMonedaCompacta(segmentoDestacado.total)
                      : formatearMonedaCompacta(gastoTotal)}
                  </span>
                  <span className="text-[11px] font-medium text-muted-foreground">
                    {segmentoDestacado
                      ? formatearPorcentaje(segmentoDestacado.porcentaje)
                      : `${cantidadTotal} ${cantidadTotal === 1 ? "gasto" : "gastos"}`}
                  </span>
                </div>
              </div>

              {/* Desglose y leyenda interactiva */}
              <div className="flex flex-1 flex-col gap-3 w-full min-w-0">
                {segmentos.map((seg) => {
                  const esActivo = activoId === seg.id;
                  return (
                    <Tooltip key={seg.id}>
                      <TooltipTrigger
                        render={
                          <button
                            type="button"
                            onMouseEnter={() => setActivoId(seg.id)}
                            onMouseLeave={() => setActivoId(null)}
                            onFocus={() => setActivoId(seg.id)}
                            onBlur={() => setActivoId(null)}
                            className={cn(
                              "flex flex-col gap-1.5 rounded-lg border p-3 text-left transition-all cursor-pointer",
                              esActivo
                                ? "border-primary/40 bg-muted/60 shadow-2xs"
                                : "border-border/60 bg-background/60 hover:bg-muted/40",
                            )}
                          />
                        }
                      >
                        <div className="flex items-center justify-between gap-2 w-full">
                          <div className="flex items-center gap-2 min-w-0">
                            <span
                              className={cn(
                                "size-2.5 rounded-full shrink-0",
                                seg.dotClass,
                              )}
                            />
                            <IconoSegmento id={seg.id} />
                            <span className="text-xs font-semibold text-foreground truncate">
                              {seg.label}
                            </span>
                          </div>

                          <span
                            className={cn(
                              "rounded-full px-2 py-0.5 text-[11px] font-semibold tabular-nums shrink-0",
                              seg.badgeClass,
                            )}
                          >
                            {formatearPorcentaje(seg.porcentaje)}
                          </span>
                        </div>

                        <div className="flex items-baseline justify-between gap-2 w-full">
                          <span className="text-sm font-bold tracking-tight text-foreground tabular-nums">
                            {formatearMonedaAnalisis(seg.total)}
                          </span>
                          <span className="text-[11px] text-muted-foreground">
                            {seg.cantidad}{" "}
                            {seg.cantidad === 1 ? "registro" : "registros"}
                          </span>
                        </div>

                        <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted">
                          <div
                            className={cn(
                              "h-full rounded-full transition-all duration-300",
                              seg.barClass,
                            )}
                            style={{
                              width: `${Math.min(100, seg.porcentaje)}%`,
                            }}
                          />
                        </div>
                      </TooltipTrigger>

                      <TooltipContent side="top" className="max-w-xs p-2.5">
                        <div className="flex flex-col gap-1 text-xs">
                          <span className="font-semibold">{seg.label}</span>
                          <span className="text-[11px] opacity-80">
                            {seg.descripcion}
                          </span>
                          <div className="flex justify-between gap-4 pt-1 border-t border-background/15">
                            <span className="opacity-80">Importe:</span>
                            <span className="font-bold tabular-nums">
                              {formatearMonedaAnalisis(seg.total)} (
                              {formatearPorcentaje(seg.porcentaje)})
                            </span>
                          </div>
                          <div className="flex justify-between gap-4 text-[11px] opacity-85">
                            <span>Ticket promedio:</span>
                            <span className="tabular-nums">
                              {formatearMonedaAnalisis(seg.promedio)}
                            </span>
                          </div>
                        </div>
                      </TooltipContent>
                    </Tooltip>
                  );
                })}
              </div>
            </div>
          )}
        </CardContent>
      </div>

      {/* Nota explícita sobre alcance del modelo actual de datos */}
      <div className="px-4 pb-4 pt-2">
        <div className="flex items-start gap-2 rounded-lg border border-border/60 bg-muted/35 px-3 py-2 text-[11px] leading-relaxed text-muted-foreground">
          <InfoIcon
            className="size-3.5 text-primary shrink-0 mt-0.5"
            weight="duotone"
          />
          <span>
            Los tickets aún no incluyen un campo de categoría operativa en la
            API y las programaciones de Gastos recurrentes/Servicios se excluyen
            por no ser pagos ejecutados; la distribución muestra la
            clasificación real registrada en cada ticket.
          </span>
        </div>
      </div>
    </Card>
  );
}
