"use client";

import { useState } from "react";
import Link from "next/link";
import {
  ChartLineUpIcon,
  ArrowUpRightIcon,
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
import { Button } from "@/components/ui/button";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import type { PuntoPeriodoAnalisis } from "@/types/analisis";
import {
  formatearMonedaCompactaDashboard,
  formatearMonedaDashboard,
} from "./dashboardUtils";

interface DashboardEvolucionCardProps {
  puntos: PuntoPeriodoAnalisis[];
}

function calcularTope(maxValor: number): number {
  if (maxValor <= 0) return 1000;
  const mag = Math.pow(10, Math.floor(Math.log10(maxValor)));
  const norm = maxValor / mag;
  if (norm <= 1.5) return 1.5 * mag;
  if (norm <= 2) return 2 * mag;
  if (norm <= 3) return 3 * mag;
  if (norm <= 5) return 5 * mag;
  if (norm <= 7.5) return 7.5 * mag;
  return 10 * mag;
}

export function DashboardEvolucionCard({
  puntos,
}: DashboardEvolucionCardProps) {
  const [indiceActivo, setIndiceActivo] = useState<number | null>(null);

  const tieneDatos = puntos.some((p) => p.total > 0);
  const maxValor = puntos.reduce((m, p) => Math.max(m, p.total), 0);
  const tope = calcularTope(maxValor);

  // Dimensiones internas del lienzo SVG
  const width = 560;
  const height = 180;
  const padX = 24;
  const padTop = 14;
  const padBottom = 14;
  const plotW = width - padX * 2;
  const plotH = height - padTop - padBottom;

  const coordenadas = puntos.map((p, idx) => {
    const x =
      puntos.length === 1
        ? width / 2
        : padX + (idx / (puntos.length - 1)) * plotW;
    const ratio = tope > 0 ? Math.min(1, Math.max(0, p.total / tope)) : 0;
    const y = padTop + plotH - ratio * plotH;
    return { x, y, punto: p };
  });

  const lineaPath = coordenadas
    .map((c, idx) => `${idx === 0 ? "M" : "L"} ${c.x.toFixed(1)} ${c.y.toFixed(1)}`)
    .join(" ");

  const baseY = padTop + plotH;
  const areaPath =
    coordenadas.length > 1
      ? `${lineaPath} L ${coordenadas[coordenadas.length - 1].x.toFixed(1)} ${baseY} L ${coordenadas[0].x.toFixed(1)} ${baseY} Z`
      : "";

  const nivelesY = [1, 0.5, 0];

  return (
    <Card className="border-border/60 shadow-xs flex flex-col justify-between w-full max-w-full min-w-0">
      <div>
        <CardHeader className="flex flex-row items-start justify-between gap-3 border-b border-border/50 pb-4">
          <div className="flex flex-col gap-1 min-w-0">
            <div className="flex items-center gap-2">
              <div className="flex size-7 shrink-0 items-center justify-center rounded-md bg-primary/10 text-primary">
                <ChartLineUpIcon className="size-4" weight="duotone" />
              </div>
              <CardTitle className="text-base font-semibold">
                Evolución de gastos
              </CardTitle>
            </div>
            <CardDescription className="text-xs">
              Tendencia mensual de los gastos operativos registrados en los
              últimos meses.
            </CardDescription>
          </div>

          <Button
            variant="ghost"
            size="xs"
            render={<Link href="/app/analisis" />}
            className="gap-1 text-xs text-muted-foreground hover:text-primary shrink-0"
          >
            <span>Análisis</span>
            <ArrowUpRightIcon className="size-3.5" weight="bold" />
          </Button>
        </CardHeader>

        <CardContent className="pt-5">
          {!tieneDatos ? (
            <div className="flex flex-col items-center justify-center py-12 text-center">
              <div className="flex size-12 items-center justify-center rounded-full bg-muted text-muted-foreground">
                <ChartLineUpIcon className="size-6" weight="duotone" />
              </div>
              <p className="mt-3 text-sm font-semibold text-foreground">
                Sin historial mensual para graficar
              </p>
              <p className="mt-1 max-w-xs text-xs text-muted-foreground">
                Registra tickets de gastos para visualizar la tendencia de los
                últimos meses.
              </p>
            </div>
          ) : (
            <div className="flex flex-col gap-2">
              <div className="flex gap-3 items-stretch w-full min-w-0">
                {/* Etiquetas eje Y */}
                <div
                  aria-hidden="true"
                  className="flex flex-col justify-between py-2 text-[11px] font-medium text-muted-foreground tabular-nums text-right w-11 shrink-0 select-none"
                >
                  {nivelesY.map((nivel) => (
                    <span key={nivel} className="leading-none">
                      {formatearMonedaCompactaDashboard(tope * nivel)}
                    </span>
                  ))}
                </div>

                {/* Gráfica SVG + zonas interactivas HTML */}
                <div className="relative flex-1 min-w-0 h-48">
                  <svg
                    viewBox={`0 0 ${width} ${height}`}
                    preserveAspectRatio="none"
                    className="size-full overflow-visible"
                    aria-hidden="true"
                  >
                    <defs>
                      <linearGradient
                        id="dashboardEvolucionGrad"
                        x1="0"
                        y1="0"
                        x2="0"
                        y2="1"
                      >
                        <stop
                          offset="0%"
                          stopColor="var(--primary)"
                          stopOpacity="0.22"
                        />
                        <stop
                          offset="100%"
                          stopColor="var(--primary)"
                          stopOpacity="0.01"
                        />
                      </linearGradient>
                    </defs>

                    {/* Líneas guía */}
                    {nivelesY.map((nivel) => {
                      const y = padTop + plotH - nivel * plotH;
                      return (
                        <line
                          key={nivel}
                          x1={0}
                          x2={width}
                          y1={y}
                          y2={y}
                          stroke="currentColor"
                          strokeWidth="1"
                          className="text-border/60"
                        />
                      );
                    })}

                    {/* Área bajo la curva */}
                    {areaPath && (
                      <path
                        d={areaPath}
                        fill="url(#dashboardEvolucionGrad)"
                      />
                    )}

                    {/* Línea de tendencia */}
                    {coordenadas.length > 1 && (
                      <path
                        d={lineaPath}
                        fill="none"
                        stroke="var(--primary)"
                        strokeWidth="2.5"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    )}
                  </svg>

                  {/* Nodos circulares proporcionales (sin deformación de aspect-ratio) */}
                  {coordenadas.map((c, idx) => {
                    const leftPct = (c.x / width) * 100;
                    const topPct = (c.y / height) * 100;
                    const activo = indiceActivo === idx;

                    return (
                      <div
                        key={c.punto.key}
                        aria-hidden="true"
                        className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 transition-transform duration-150"
                        style={{ left: `${leftPct}%`, top: `${topPct}%` }}
                      >
                        <span
                          className={
                            activo
                              ? "block size-3.5 rounded-full bg-primary ring-4 ring-primary/25"
                              : "block size-2.5 rounded-full bg-background border-2 border-primary"
                          }
                        />
                      </div>
                    );
                  })}

                  {/* Columnas interactivas con Tooltip */}
                  <div className="absolute inset-0 flex">
                    {coordenadas.map((c, idx) => (
                      <Tooltip key={c.punto.key}>
                        <TooltipTrigger
                          render={
                            <button
                              type="button"
                              onMouseEnter={() => setIndiceActivo(idx)}
                              onMouseLeave={() => setIndiceActivo(null)}
                              onFocus={() => setIndiceActivo(idx)}
                              onBlur={() => setIndiceActivo(null)}
                              aria-label={`${c.punto.label}: ${formatearMonedaDashboard(c.punto.total)} (${c.punto.cantidad} gastos)`}
                              className="flex-1 h-full cursor-pointer focus-visible:outline-none focus-visible:bg-primary/5 hover:bg-muted/25 rounded-md transition-colors"
                            />
                          }
                        />
                        <TooltipContent side="top" className="p-2.5">
                          <div className="flex flex-col gap-1 text-xs">
                            <span className="font-semibold">
                              {c.punto.label}
                            </span>
                            <div className="flex items-baseline justify-between gap-4">
                              <span className="opacity-80">Total:</span>
                              <span className="font-bold tabular-nums">
                                {formatearMonedaDashboard(c.punto.total)}
                              </span>
                            </div>
                            <span className="text-[11px] opacity-80">
                              {c.punto.cantidad}{" "}
                              {c.punto.cantidad === 1 ? "gasto" : "gastos"}
                            </span>
                            {c.punto.variacionBloquePrevioPct !== null && (
                              <div className="flex items-center gap-1 pt-0.5 border-t border-background/15 text-[11px] font-medium">
                                {c.punto.variacionBloquePrevioPct >= 0 ? (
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
                                  {c.punto.variacionBloquePrevioPct > 0
                                    ? `+${c.punto.variacionBloquePrevioPct.toFixed(1)}%`
                                    : `${c.punto.variacionBloquePrevioPct.toFixed(1)}%`}{" "}
                                  vs mes previo
                                </span>
                              </div>
                            )}
                          </div>
                        </TooltipContent>
                      </Tooltip>
                    ))}
                  </div>
                </div>
              </div>

              {/* Etiquetas eje X */}
              <div className="flex items-center justify-between pl-14 pr-2 pt-1">
                {puntos.map((p, idx) => (
                  <span
                    key={p.key}
                    className={
                      indiceActivo === idx
                        ? "text-[11px] font-semibold text-primary select-none"
                        : "text-[11px] font-medium text-muted-foreground select-none"
                    }
                  >
                    {p.labelCorto}
                  </span>
                ))}
              </div>
            </div>
          )}
        </CardContent>
      </div>
    </Card>
  );
}
