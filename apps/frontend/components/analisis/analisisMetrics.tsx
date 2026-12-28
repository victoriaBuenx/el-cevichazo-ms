"use client";

import {
  CurrencyDollarIcon,
  ReceiptIcon,
  CalculatorIcon,
  TrophyIcon,
  CheckCircleIcon,
  CalendarBlankIcon,
  ShieldCheckIcon,
} from "@phosphor-icons/react";
import { Badge } from "@/components/ui/badge";
import type {
  ComparacionPeriodosAnalisis,
  FiltrosAnalisis,
  IndicadoresAnalisis,
} from "@/types/analisis";
import { AnalisisKpiCard, type VariacionKpiBadge } from "./analisisKpiCard";
import {
  describirPeriodoSeleccionado,
  formatearDiferenciaMoneda,
  formatearMonedaAnalisis,
  formatearPorcentaje,
} from "./analisisUtils";

interface AnalisisMetricsProps {
  indicadores: IndicadoresAnalisis;
  filtros: FiltrosAnalisis;
  comparacionAutomatica: ComparacionPeriodosAnalisis;
}

export function AnalisisMetrics({
  indicadores,
  filtros,
  comparacionAutomatica,
}: AnalisisMetricsProps) {
  const descripcionPeriodo = describirPeriodoSeleccionado(filtros);
  const mostrarVariacionEnKpis =
    filtros.periodo !== "todos" &&
    comparacionAutomatica.suficienteInformacion &&
    comparacionAutomatica.referencia !== null;

  const variacionTotal: VariacionKpiBadge | null =
    mostrarVariacionEnKpis &&
    comparacionAutomatica.variacionTotalPct !== null &&
    comparacionAutomatica.referencia
      ? {
          porcentaje: comparacionAutomatica.variacionTotalPct,
          diferenciaTexto: formatearDiferenciaMoneda(
            comparacionAutomatica.diferenciaTotal,
          ),
          etiquetaReferencia: comparacionAutomatica.referencia.etiqueta,
        }
      : null;

  const variacionPromedio: VariacionKpiBadge | null =
    mostrarVariacionEnKpis &&
    comparacionAutomatica.variacionPromedioPct !== null &&
    comparacionAutomatica.referencia
      ? {
          porcentaje: comparacionAutomatica.variacionPromedioPct,
          diferenciaTexto: formatearDiferenciaMoneda(
            comparacionAutomatica.diferenciaPromedio,
          ),
          etiquetaReferencia: comparacionAutomatica.referencia.etiqueta,
        }
      : null;

  const lider = indicadores.proveedorMayorGasto;

  return (
    <div className="flex flex-col gap-3 w-full max-w-full min-w-0">
      <div className="flex flex-wrap items-center justify-between gap-2 px-0.5">
        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          <CalendarBlankIcon
            className="size-4 text-primary shrink-0"
            weight="duotone"
          />
          <span>
            Periodo consultado:{" "}
            <strong className="font-semibold text-foreground">
              {descripcionPeriodo}
            </strong>
          </span>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4 w-full max-w-full">
        <AnalisisKpiCard
          titulo="Gasto Total"
          valor={formatearMonedaAnalisis(indicadores.gastoTotal)}
          variacion={variacionTotal}
          icono={CurrencyDollarIcon}
          acentoClase="bg-emerald-500"
          iconoClase="bg-emerald-500/10 text-emerald-600 ring-emerald-500/20"
          detalle={
            indicadores.cantidadGastos > 0 ? (
              <>
                <CheckCircleIcon
                  className="size-3.5 text-emerald-600 shrink-0"
                  weight="fill"
                />
                <span className="truncate">
                  {formatearMonedaAnalisis(indicadores.gastoPagado)} pagado
                  {indicadores.gastoPendiente > 0
                    ? ` · ${formatearMonedaAnalisis(indicadores.gastoPendiente)} pend.`
                    : ""}
                </span>
              </>
            ) : (
              <span className="truncate">Sin gastos en el periodo</span>
            )
          }
        />

        <AnalisisKpiCard
          titulo="Cantidad de Gastos"
          valor={String(indicadores.cantidadGastos)}
          subvalor={indicadores.cantidadGastos === 1 ? "registro" : "registros"}
          icono={ReceiptIcon}
          acentoClase="bg-primary"
          iconoClase="bg-primary/10 text-primary ring-primary/20"
          detalle={
            indicadores.cantidadGastos > 0 ? (
              <span className="truncate">
                {indicadores.cantidadPagados} pagados ·{" "}
                {indicadores.cantidadPendientes} pendientes (
                {indicadores.totalProveedoresActivosEnPeriodo} prov.)
              </span>
            ) : (
              <span className="truncate">0 comprobantes contabilizados</span>
            )
          }
        />

        <AnalisisKpiCard
          titulo="Gasto Promedio"
          valor={formatearMonedaAnalisis(indicadores.gastoPromedio)}
          variacion={variacionPromedio}
          icono={CalculatorIcon}
          acentoClase="bg-sky-500"
          iconoClase="bg-sky-500/10 text-sky-600 ring-sky-500/20"
          detalle={
            indicadores.cantidadGastos > 0 ? (
              <span className="truncate">
                Máx: {formatearMonedaAnalisis(indicadores.gastoMaximo)} · Mín:{" "}
                {formatearMonedaAnalisis(indicadores.gastoMinimo)}
              </span>
            ) : (
              <span className="truncate">Importe medio por ticket</span>
            )
          }
        />

        <AnalisisKpiCard
          titulo="Proveedor con Mayor Gasto"
          valor={lider ? lider.proveedorNombre : "Sin registros"}
          valorTooltip={
            lider
              ? `${lider.proveedorNombre} — ${formatearMonedaAnalisis(lider.total)}`
              : undefined
          }
          icono={TrophyIcon}
          acentoClase="bg-amber-500"
          iconoClase="bg-amber-500/10 text-amber-600 ring-amber-500/20"
          detalle={
            lider ? (
              <span className="truncate">
                <strong className="font-semibold text-foreground">
                  {formatearMonedaAnalisis(lider.total)}
                </strong>{" "}
                ({formatearPorcentaje(lider.porcentaje)} · {lider.cantidad}{" "}
                {lider.cantidad === 1 ? "gasto" : "gastos"})
              </span>
            ) : (
              <span className="truncate">
                Sin proveedores con gasto en el periodo
              </span>
            )
          }
        />
      </div>
    </div>
  );
}
