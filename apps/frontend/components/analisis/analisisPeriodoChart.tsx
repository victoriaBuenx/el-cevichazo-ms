"use client";

import {
  ChartBarIcon,
  TrendUpIcon,
  TrendDownIcon,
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
  AgrupacionPeriodoAnalisis,
  GranularidadPeriodo,
  PuntoPeriodoAnalisis,
} from "@/types/analisis";
import {
  formatearMonedaAnalisis,
  formatearMonedaCompacta,
  formatearPorcentaje,
  formatearVariacionPct,
} from "./analisisUtils";

interface AnalisisPeriodoChartProps {
  puntos: PuntoPeriodoAnalisis[];
  agrupacionSeleccionada: AgrupacionPeriodoAnalisis;
  granularidadEfectiva: GranularidadPeriodo;
  onAgrupacionChange: (agrupacion: AgrupacionPeriodoAnalisis) => void;
}

const OPCIONES_AGRUPACION: {
  id: AgrupacionPeriodoAnalisis;
  label: string;
}[] = [
  { id: "auto", label: "Auto" },
  { id: "dia", label: "Día" },
  { id: "semana", label: "Semana" },
  { id: "mes", label: "Mes" },
  { id: "anio", label: "Año" },
];

const ETIQUETA_GRANULARIDAD: Record<GranularidadPeriodo, string> = {
  dia: "diario",
  semana: "semanal",
  mes: "mensual",
  anio: "anual",
};

function calcularTopeEscala(maxValor: number): number {
  if (maxValor <= 0) return 1000;
  const magnitud = Math.pow(10, Math.floor(Math.log10(maxValor)));
  const normalizado = maxValor / magnitud;

  let factor = 10;
  if (normalizado <= 1.2) factor = 1.2;
  else if (normalizado <= 1.5) factor = 1.5;
  else if (normalizado <= 2) factor = 2;
  else if (normalizado <= 2.5) factor = 2.5;
  else if (normalizado <= 3) factor = 3;
  else if (normalizado <= 4) factor = 4;
  else if (normalizado <= 5) factor = 5;
  else if (normalizado <= 6) factor = 6;
  else if (normalizado <= 8) factor = 8;

  return factor * magnitud;
}

export function AnalisisPeriodoChart({
  puntos,
  agrupacionSeleccionada,
  granularidadEfectiva,
  onAgrupacionChange,
}: AnalisisPeriodoChartProps) {
  const tieneDatos = puntos.some((p) => p.total > 0);

  const totalAcumulado = puntos.reduce((acc, p) => acc + p.total, 0);
  const promedioPorBloque =
    puntos.length > 0 ? totalAcumulado / puntos.length : 0;

  const puntoMaximo = puntos.reduce<PuntoPeriodoAnalisis | null>(
    (max, p) => (!max || p.total > max.total ? p : max),
    null,
  );

  const maxValor = puntoMaximo?.total ?? 0;
  const topeEscala = calcularTopeEscala(maxValor);
  const nivelesY = [1, 0.75, 0.5, 0.25, 0];
  const alturaPromedioPct =
    topeEscala > 0 ? Math.min(100, (promedioPorBloque / topeEscala) * 100) : 0;

  const pasoEtiquetasX =
    puntos.length > 24 ? 4 : puntos.length > 14 ? 2 : 1;

  return (
    <Card className="border-border/60 shadow-xs w-full max-w-full min-w-0">
      <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between border-b border-border/50 pb-4">
        <div className="flex flex-col gap-1 min-w-0">
          <div className="flex items-center gap-2">
            <div className="flex size-7 shrink-0 items-center justify-center rounded-md bg-primary/10 text-primary">
              <ChartBarIcon className="size-4" weight="duotone" />
            </div>
            <CardTitle className="text-base font-semibold">
              Comportamiento de los gastos por periodo
            </CardTitle>
          </div>
          <CardDescription className="text-xs">
            {tieneDatos && puntoMaximo ? (
              <>
                Desglose {ETIQUETA_GRANULARIDAD[granularidadEfectiva]} ·
                Promedio por bloque:{" "}
                <strong className="font-semibold text-foreground">
                  {formatearMonedaAnalisis(promedioPorBloque)}
                </strong>{" "}
                · Mayor gasto:{" "}
                <strong className="font-semibold text-foreground">
                  {puntoMaximo.label} (
                  {formatearMonedaAnalisis(puntoMaximo.total)})
                </strong>
              </>
            ) : (
              "Evolución temporal de los importes registrados para identificar tendencias y picos operativos."
            )}
          </CardDescription>
        </div>

        <div
          role="group"
          aria-label="Agrupar gráfica temporal por"
          className="flex items-center rounded-lg bg-muted/50 p-0.5 border border-border/50 self-start shrink-0"
        >
          {OPCIONES_AGRUPACION.map((op) => {
            const activo = agrupacionSeleccionada === op.id;
            return (
              <button
                key={op.id}
                type="button"
                onClick={() => onAgrupacionChange(op.id)}
                className={cn(
                  "px-2.5 py-1 text-xs font-medium rounded-md transition-colors cursor-pointer",
                  activo
                    ? "bg-background text-foreground shadow-xs font-semibold"
                    : "text-muted-foreground hover:text-foreground",
                )}
              >
                {op.label}
              </button>
            );
          })}
        </div>
      </CardHeader>

      <CardContent className="pt-5">
        {!tieneDatos ? (
          <div className="flex flex-col items-center justify-center py-12 text-center">
            <div className="flex size-12 items-center justify-center rounded-full bg-muted text-muted-foreground">
              <ChartBarIcon className="size-6" weight="duotone" />
            </div>
            <p className="mt-3 text-sm font-semibold text-foreground">
              Sin movimientos para graficar en este periodo
            </p>
            <p className="mt-1 max-w-md text-xs text-muted-foreground">
              No se encontraron gastos registrados con los criterios actuales.
              Prueba ampliando el rango de fechas o restableciendo los filtros.
            </p>
          </div>
        ) : (
          <div className="flex flex-col gap-4">
            <div className="flex gap-3 w-full min-w-0">
              {/* Eje Y */}
              <div
                aria-hidden="true"
                className="flex flex-col justify-between h-56 pb-6 text-[11px] font-medium text-muted-foreground tabular-nums shrink-0 select-none text-right w-12"
              >
                {nivelesY.map((nivel) => (
                  <span key={nivel} className="leading-none">
                    {formatearMonedaCompacta(topeEscala * nivel)}
                  </span>
                ))}
              </div>

              {/* Área de trazado */}
              <div className="relative flex-1 min-w-0 overflow-x-auto">
                <div
                  className="relative h-56 pb-6"
                  style={{
                    minWidth:
                      puntos.length > 18 ? `${puntos.length * 36}px` : "100%",
                  }}
                >
                  {/* Líneas guía horizontales */}
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-x-0 top-0 bottom-6 flex flex-col justify-between"
                  >
                    {nivelesY.map((nivel) => (
                      <div
                        key={nivel}
                        className="w-full border-b border-border/50 last:border-border"
                      />
                    ))}
                  </div>

                  {/* Línea de promedio */}
                  {promedioPorBloque > 0 && puntos.length > 1 && (
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-x-0 z-10 border-t border-dashed border-emerald-600/70 dark:border-emerald-400/70"
                      style={{
                        bottom: `calc(1.5rem + ${(alturaPromedioPct / 100) * 12.5}rem)`,
                      }}
                    >
                      <span className="absolute right-1 -top-5 rounded bg-emerald-500/15 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-700 dark:text-emerald-300 backdrop-blur-xs">
                        Prom. {formatearMonedaCompacta(promedioPorBloque)}
                      </span>
                    </div>
                  )}

                  {/* Columnas */}
                  <div className="relative z-20 flex h-full items-end gap-1.5 sm:gap-2 px-1">
                    {puntos.map((punto, idx) => {
                      const alturaPct =
                        topeEscala > 0
                          ? Math.max(
                              punto.total > 0 ? 3 : 0,
                              (punto.total / topeEscala) * 100,
                            )
                          : 0;
                      const pctPagadoInterno =
                        punto.total > 0
                          ? (punto.pagado / punto.total) * 100
                          : 0;
                      const pctPendienteInterno =
                        punto.total > 0
                          ? (punto.pendiente / punto.total) * 100
                          : 0;
                      const mostrarLabel =
                        idx % pasoEtiquetasX === 0 ||
                        idx === puntos.length - 1;

                      return (
                        <div
                          key={punto.key}
                          className="flex h-full flex-1 flex-col items-center justify-end min-w-[20px]"
                        >
                          <Tooltip>
                            <TooltipTrigger
                              render={
                                <button
                                  type="button"
                                  aria-label={`${punto.label}: ${formatearMonedaAnalisis(punto.total)} (${punto.cantidad} gastos)`}
                                  className="group/bar relative flex h-[calc(100%-1.5rem)] w-full items-end justify-center rounded-md px-0.5 transition-colors hover:bg-muted/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring cursor-pointer"
                                />
                              }
                            >
                              {punto.total > 0 ? (
                                <div
                                  className="flex w-full max-w-11 flex-col overflow-hidden rounded-t-md shadow-2xs ring-1 ring-black/5 transition-all duration-200 group-hover/bar:brightness-110 group-hover/bar:ring-2 group-hover/bar:ring-primary/40"
                                  style={{ height: `${alturaPct}%` }}
                                >
                                  {pctPendienteInterno > 0 && (
                                    <div
                                      className="w-full bg-amber-400 dark:bg-amber-500 transition-all"
                                      style={{
                                        height: `${pctPendienteInterno}%`,
                                      }}
                                    />
                                  )}
                                  {pctPagadoInterno > 0 && (
                                    <div
                                      className="w-full bg-primary transition-all"
                                      style={{
                                        height: `${pctPagadoInterno}%`,
                                      }}
                                    />
                                  )}
                                </div>
                              ) : (
                                <div className="h-1 w-full max-w-8 rounded-full bg-border/70 group-hover/bar:bg-muted-foreground/40" />
                              )}
                            </TooltipTrigger>

                            <TooltipContent
                              side="top"
                              className="max-w-xs p-2.5"
                            >
                              <div className="flex flex-col gap-1 text-xs">
                                <span className="font-semibold">
                                  {punto.label}
                                </span>
                                <div className="flex items-baseline justify-between gap-4">
                                  <span className="opacity-80">
                                    Gasto total:
                                  </span>
                                  <span className="font-bold tabular-nums">
                                    {formatearMonedaAnalisis(punto.total)}
                                  </span>
                                </div>
                                <div className="flex items-baseline justify-between gap-4 text-[11px] opacity-85">
                                  <span>Registros:</span>
                                  <span>
                                    {punto.cantidad}{" "}
                                    {punto.cantidad === 1
                                      ? "ticket"
                                      : "tickets"}{" "}
                                    ({formatearPorcentaje(punto.porcentaje)})
                                  </span>
                                </div>
                                {punto.total > 0 && (
                                  <div className="flex items-center justify-between gap-3 pt-1 border-t border-background/15 text-[11px] opacity-85">
                                    <span>
                                      Pagado:{" "}
                                      {formatearMonedaAnalisis(punto.pagado)}
                                    </span>
                                    {punto.pendiente > 0 && (
                                      <span>
                                        Pend.:{" "}
                                        {formatearMonedaAnalisis(
                                          punto.pendiente,
                                        )}
                                      </span>
                                    )}
                                  </div>
                                )}
                                {punto.variacionBloquePrevioPct !== null && (
                                  <div className="flex items-center gap-1 pt-0.5 text-[11px] font-medium">
                                    {punto.variacionBloquePrevioPct >= 0 ? (
                                      <TrendUpIcon
                                        className="size-3 shrink-0"
                                        weight="bold"
                                      />
                                    ) : (
                                      <TrendDownIcon
                                        className="size-3 shrink-0"
                                        weight="bold"
                                      />
                                    )}
                                    <span>
                                      {formatearVariacionPct(
                                        punto.variacionBloquePrevioPct,
                                      )}{" "}
                                      vs bloque anterior
                                    </span>
                                  </div>
                                )}
                              </div>
                            </TooltipContent>
                          </Tooltip>

                          <div className="flex h-6 w-full items-center justify-center pt-1.5">
                            {mostrarLabel && (
                              <span
                                className="truncate text-[10px] font-medium text-muted-foreground select-none"
                                title={punto.label}
                              >
                                {punto.labelCorto}
                              </span>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>

            {/* Leyenda */}
            <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-border/40 text-xs text-muted-foreground">
              <div className="flex flex-wrap items-center gap-4">
                <span className="inline-flex items-center gap-1.5">
                  <span className="size-2.5 rounded-xs bg-primary" />
                  <span>Gasto liquidado (pagado)</span>
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="size-2.5 rounded-xs bg-amber-400 dark:bg-amber-500" />
                  <span>Pendiente de pago</span>
                </span>
                {puntos.length > 1 && (
                  <span className="inline-flex items-center gap-1.5">
                    <span className="w-4 border-t border-dashed border-emerald-600 dark:border-emerald-400" />
                    <span>Promedio por periodo</span>
                  </span>
                )}
              </div>
              <span className="text-[11px]">
                Pasa el cursor sobre cada barra para consultar su detalle
              </span>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
