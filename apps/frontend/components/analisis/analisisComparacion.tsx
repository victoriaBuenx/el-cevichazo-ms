"use client";

import { useState } from "react";
import {
  ArrowsLeftRightIcon,
  TrendUpIcon,
  TrendDownIcon,
  MinusIcon,
  InfoIcon,
  StorefrontIcon,
  ChartDonutIcon,
} from "@phosphor-icons/react";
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
import { cn } from "@/lib/utils";
import type {
  ComparacionPeriodosAnalisis,
  DimensionTipoGasto,
  ModoComparacionAnalisis,
  OpcionMesAnalisis,
  VariacionItemAnalisis,
} from "@/types/analisis";
import {
  formatearDiferenciaMoneda,
  formatearMonedaAnalisis,
  formatearVariacionPct,
} from "./analisisUtils";

interface AnalisisComparacionProps {
  comparacion: ComparacionPeriodosAnalisis;
  modo: ModoComparacionAnalisis;
  onModoChange: (modo: ModoComparacionAnalisis) => void;
  mesesDisponibles: OpcionMesAnalisis[];
  mesActualClave: string;
  mesReferenciaClave: string;
  onMesActualChange: (clave: string) => void;
  onMesReferenciaChange: (clave: string) => void;
  dimensionTipo: DimensionTipoGasto;
}

function VariacionPill({
  item,
  etiquetaRef,
}: {
  item: {
    diferenciaImporte: number;
    variacionPorcentaje: number | null;
    estadoVariacion: VariacionItemAnalisis["estadoVariacion"];
  };
  etiquetaRef?: string;
}) {
  if (item.estadoVariacion === "nuevo") {
    return (
      <Badge
        variant="secondary"
        className="bg-sky-100 text-sky-800 dark:bg-sky-950/60 dark:text-sky-300 font-semibold text-[11px] px-2 py-0.5"
      >
        Sin registro en {etiquetaRef ?? "referencia"}
      </Badge>
    );
  }

  const esAumento = item.estadoVariacion === "aumento";
  const esDisminucion =
    item.estadoVariacion === "disminucion" ||
    item.estadoVariacion === "sin_gasto_actual";

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold tabular-nums",
        esAumento
          ? "bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300"
          : esDisminucion
            ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-400"
            : "bg-muted text-muted-foreground",
      )}
    >
      {esAumento ? (
        <TrendUpIcon className="size-3 shrink-0" weight="bold" />
      ) : esDisminucion ? (
        <TrendDownIcon className="size-3 shrink-0" weight="bold" />
      ) : (
        <MinusIcon className="size-3 shrink-0" weight="bold" />
      )}
      <span>{formatearVariacionPct(item.variacionPorcentaje)}</span>
    </span>
  );
}

export function AnalisisComparacion({
  comparacion,
  modo,
  onModoChange,
  mesesDisponibles,
  mesActualClave,
  mesReferenciaClave,
  onMesActualChange,
  onMesReferenciaChange,
  dimensionTipo,
}: AnalisisComparacionProps) {
  const [verTodosProveedores, setVerTodosProveedores] = useState(false);

  const puedeCompararMeses = mesesDisponibles.length >= 2;
  const actual = comparacion.actual;
  const referencia = comparacion.referencia;

  const proveedoresVisibles = verTodosProveedores
    ? comparacion.porProveedor
    : comparacion.porProveedor.slice(0, 5);

  const variacionesTipo =
    dimensionTipo === "metodo_pago"
      ? comparacion.porMetodoPago
      : comparacion.porEstadoPago;

  return (
    <Card className="border-border/60 shadow-xs w-full max-w-full min-w-0">
      <CardHeader className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between border-b border-border/50 pb-4">
        <div className="flex flex-col gap-1 min-w-0">
          <div className="flex items-center gap-2">
            <div className="flex size-7 shrink-0 items-center justify-center rounded-md bg-sky-500/10 text-sky-600">
              <ArrowsLeftRightIcon className="size-4" weight="duotone" />
            </div>
            <CardTitle className="text-base font-semibold">
              Comparación y variación entre periodos
            </CardTitle>
          </div>
          <CardDescription className="text-xs">
            Identifica incrementos o disminuciones en el gasto total, por tipo
            de clasificación y por proveedor respecto a un periodo de
            referencia.
          </CardDescription>
        </div>

        <div className="flex flex-wrap items-center gap-2 self-start shrink-0">
          <div
            role="group"
            aria-label="Modo de comparación entre periodos"
            className="flex items-center rounded-lg bg-muted/50 p-0.5 border border-border/50"
          >
            <button
              type="button"
              onClick={() => onModoChange("automatico")}
              className={cn(
                "px-2.5 py-1 text-xs font-medium rounded-md transition-colors cursor-pointer",
                modo === "automatico"
                  ? "bg-background text-foreground shadow-xs font-semibold"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              Periodo anterior
            </button>
            <button
              type="button"
              onClick={() => onModoChange("meses")}
              disabled={!puedeCompararMeses}
              title={
                puedeCompararMeses
                  ? "Elegir dos meses específicos para comparar"
                  : "Se requieren gastos en al menos dos meses distintos"
              }
              className={cn(
                "px-2.5 py-1 text-xs font-medium rounded-md transition-colors",
                !puedeCompararMeses
                  ? "opacity-50 cursor-not-allowed text-muted-foreground"
                  : modo === "meses"
                    ? "bg-background text-foreground shadow-xs font-semibold cursor-pointer"
                    : "text-muted-foreground hover:text-foreground cursor-pointer",
              )}
            >
              Elegir meses
            </button>
          </div>

          {modo === "meses" && puedeCompararMeses && (
            <div className="flex flex-wrap items-center gap-1.5">
              <select
                value={mesActualClave}
                onChange={(e) => onMesActualChange(e.target.value)}
                aria-label="Mes analizado"
                className="h-8 rounded-lg border border-border/70 bg-background px-2.5 text-xs font-medium text-foreground cursor-pointer"
              >
                {mesesDisponibles.map((m) => (
                  <option key={m.key} value={m.key}>
                    {m.label}
                  </option>
                ))}
              </select>
              <span className="text-xs text-muted-foreground font-medium">
                vs
              </span>
              <select
                value={mesReferenciaClave}
                onChange={(e) => onMesReferenciaChange(e.target.value)}
                aria-label="Mes de referencia"
                className="h-8 rounded-lg border border-border/70 bg-background px-2.5 text-xs font-medium text-foreground cursor-pointer"
              >
                {mesesDisponibles.map((m) => (
                  <option key={m.key} value={m.key}>
                    {m.label}
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>
      </CardHeader>

      <CardContent className="pt-5">
        {!comparacion.suficienteInformacion || !actual || !referencia ? (
          <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-border/80 bg-muted/20 p-8 text-center">
            <div className="flex size-11 items-center justify-center rounded-full bg-muted text-muted-foreground">
              <InfoIcon className="size-5" weight="duotone" />
            </div>
            <p className="mt-3 text-sm font-semibold text-foreground">
              Información insuficiente para comparar periodos
            </p>
            <p className="mt-1 max-w-lg text-xs leading-relaxed text-muted-foreground">
              {comparacion.motivoInsuficiente ??
                "Se requieren gastos registrados tanto en el periodo analizado como en el periodo de referencia para presentar variaciones confiables."}
            </p>
            {modo === "automatico" && puedeCompararMeses && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => onModoChange("meses")}
                className="mt-4 text-xs"
              >
                Comparar meses con registros disponibles
              </Button>
            )}
          </div>
        ) : (
          <div className="flex flex-col gap-5">
            {/* Encabezado explícito de periodos comparados */}
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border/60 bg-muted/30 px-3.5 py-2.5 text-xs">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-muted-foreground">Analizando:</span>
                <strong className="font-semibold text-foreground">
                  {actual.etiqueta}
                </strong>
                <span className="text-muted-foreground">
                  ({actual.rangoTexto})
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-muted-foreground">
                  Periodo de referencia:
                </span>
                <strong className="font-semibold text-foreground">
                  {referencia.etiqueta}
                </strong>
                <span className="text-muted-foreground">
                  ({referencia.rangoTexto})
                </span>
              </div>
            </div>

            {/* Resumen de variación general */}
            <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
              {/* Gasto total */}
              <div className="flex flex-col gap-2 rounded-xl border border-border/60 bg-background/70 p-4">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-medium text-muted-foreground">
                    Variación del gasto total
                  </span>
                  <VariacionPill
                    item={{
                      diferenciaImporte: comparacion.diferenciaTotal,
                      variacionPorcentaje: comparacion.variacionTotalPct,
                      estadoVariacion:
                        comparacion.diferenciaTotal > 0.005
                          ? "aumento"
                          : comparacion.diferenciaTotal < -0.005
                            ? "disminucion"
                            : "sin_cambio",
                    }}
                  />
                </div>
                <div className="flex items-baseline gap-2">
                  <span className="text-lg font-bold tracking-tight text-foreground tabular-nums">
                    {formatearDiferenciaMoneda(comparacion.diferenciaTotal)}
                  </span>
                </div>
                <div className="text-[11px] text-muted-foreground flex items-center justify-between gap-2 pt-1 border-t border-border/40">
                  <span>
                    Actual:{" "}
                    <strong className="text-foreground tabular-nums">
                      {formatearMonedaAnalisis(actual.total)}
                    </strong>
                  </span>
                  <span>
                    Ref.:{" "}
                    <strong className="text-foreground tabular-nums">
                      {formatearMonedaAnalisis(referencia.total)}
                    </strong>
                  </span>
                </div>
              </div>

              {/* Cantidad de gastos */}
              <div className="flex flex-col gap-2 rounded-xl border border-border/60 bg-background/70 p-4">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-medium text-muted-foreground">
                    Variación en registros
                  </span>
                  <VariacionPill
                    item={{
                      diferenciaImporte: comparacion.diferenciaCantidad,
                      variacionPorcentaje: comparacion.variacionCantidadPct,
                      estadoVariacion:
                        comparacion.diferenciaCantidad > 0
                          ? "aumento"
                          : comparacion.diferenciaCantidad < 0
                            ? "disminucion"
                            : "sin_cambio",
                    }}
                  />
                </div>
                <div className="flex items-baseline gap-2">
                  <span className="text-lg font-bold tracking-tight text-foreground tabular-nums">
                    {comparacion.diferenciaCantidad > 0
                      ? `+${comparacion.diferenciaCantidad}`
                      : comparacion.diferenciaCantidad}{" "}
                    {Math.abs(comparacion.diferenciaCantidad) === 1
                      ? "registro"
                      : "registros"}
                  </span>
                </div>
                <div className="text-[11px] text-muted-foreground flex items-center justify-between gap-2 pt-1 border-t border-border/40">
                  <span>
                    Actual:{" "}
                    <strong className="text-foreground tabular-nums">
                      {actual.cantidad}
                    </strong>
                  </span>
                  <span>
                    Ref.:{" "}
                    <strong className="text-foreground tabular-nums">
                      {referencia.cantidad}
                    </strong>
                  </span>
                </div>
              </div>

              {/* Gasto promedio */}
              <div className="flex flex-col gap-2 rounded-xl border border-border/60 bg-background/70 p-4">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-medium text-muted-foreground">
                    Variación del gasto promedio
                  </span>
                  <VariacionPill
                    item={{
                      diferenciaImporte: comparacion.diferenciaPromedio,
                      variacionPorcentaje: comparacion.variacionPromedioPct,
                      estadoVariacion:
                        comparacion.diferenciaPromedio > 0.005
                          ? "aumento"
                          : comparacion.diferenciaPromedio < -0.005
                            ? "disminucion"
                            : "sin_cambio",
                    }}
                  />
                </div>
                <div className="flex items-baseline gap-2">
                  <span className="text-lg font-bold tracking-tight text-foreground tabular-nums">
                    {formatearDiferenciaMoneda(comparacion.diferenciaPromedio)}
                  </span>
                </div>
                <div className="text-[11px] text-muted-foreground flex items-center justify-between gap-2 pt-1 border-t border-border/40">
                  <span>
                    Actual:{" "}
                    <strong className="text-foreground tabular-nums">
                      {formatearMonedaAnalisis(actual.promedio)}
                    </strong>
                  </span>
                  <span>
                    Ref.:{" "}
                    <strong className="text-foreground tabular-nums">
                      {formatearMonedaAnalisis(referencia.promedio)}
                    </strong>
                  </span>
                </div>
              </div>
            </div>

            {/* Desglose por tipo y por proveedor */}
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
              {/* Variación por tipo de gasto */}
              <div className="flex flex-col gap-3 rounded-xl border border-border/60 bg-background/40 p-4">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <ChartDonutIcon
                      className="size-4 text-emerald-600 shrink-0"
                      weight="duotone"
                    />
                    <h4 className="text-xs font-semibold uppercase tracking-wider text-foreground">
                      Variación por tipo (
                      {dimensionTipo === "metodo_pago"
                        ? "método de pago"
                        : "estado de pago"}
                      )
                    </h4>
                  </div>
                </div>

                <div className="flex flex-col gap-2.5">
                  {variacionesTipo.map((item) => (
                    <div
                      key={item.id}
                      className="flex flex-col gap-1.5 rounded-lg border border-border/50 bg-card p-3"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-semibold text-foreground">
                          {item.nombre}
                        </span>
                        <VariacionPill
                          item={item}
                          etiquetaRef="periodo previo"
                        />
                      </div>

                      <div className="flex flex-wrap items-baseline justify-between gap-2 text-xs">
                        <span className="text-muted-foreground">
                          {formatearMonedaAnalisis(item.montoReferencia)} →{" "}
                          <strong className="text-foreground tabular-nums">
                            {formatearMonedaAnalisis(item.montoActual)}
                          </strong>
                        </span>
                        <span className="font-semibold text-foreground tabular-nums">
                          {formatearDiferenciaMoneda(item.diferenciaImporte)}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Variación por proveedor */}
              <div className="flex flex-col gap-3 rounded-xl border border-border/60 bg-background/40 p-4">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <StorefrontIcon
                      className="size-4 text-amber-600 shrink-0"
                      weight="duotone"
                    />
                    <h4 className="text-xs font-semibold uppercase tracking-wider text-foreground">
                      Variación por proveedor
                    </h4>
                  </div>
                  {comparacion.porProveedor.length > 5 && (
                    <button
                      type="button"
                      onClick={() => setVerTodosProveedores((prev) => !prev)}
                      className="text-xs font-medium text-primary hover:underline cursor-pointer"
                    >
                      {verTodosProveedores
                        ? "Ver top 5"
                        : `Ver todos (${comparacion.porProveedor.length})`}
                    </button>
                  )}
                </div>

                <div className="flex flex-col gap-2">
                  {proveedoresVisibles.map((item) => (
                    <div
                      key={item.id}
                      className="flex flex-col gap-1 rounded-lg border border-border/50 bg-card px-3 py-2.5"
                    >
                      <div className="flex items-center justify-between gap-2 min-w-0">
                        <div className="flex items-center gap-2 min-w-0">
                          <Avatar className="size-5 shrink-0">
                            <AvatarFallback className="bg-primary/10 text-[10px] font-semibold text-primary">
                              {item.nombre.charAt(0).toUpperCase()}
                            </AvatarFallback>
                          </Avatar>
                          <span className="truncate text-xs font-semibold text-foreground">
                            {item.nombre}
                          </span>
                        </div>
                        <VariacionPill
                          item={item}
                          etiquetaRef="referencia"
                        />
                      </div>

                      <div className="flex flex-wrap items-baseline justify-between gap-2 text-[11px] pl-7">
                        <span className="text-muted-foreground tabular-nums">
                          {formatearMonedaAnalisis(item.montoReferencia)} →{" "}
                          <strong className="text-foreground">
                            {formatearMonedaAnalisis(item.montoActual)}
                          </strong>
                        </span>
                        <span className="font-semibold text-foreground tabular-nums">
                          {formatearDiferenciaMoneda(item.diferenciaImporte)}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
