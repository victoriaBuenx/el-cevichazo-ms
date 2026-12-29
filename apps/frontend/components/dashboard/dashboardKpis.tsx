"use client";

import {
  CurrencyDollarIcon,
  ReceiptIcon,
  HourglassHighIcon,
  WalletIcon,
  CheckCircleIcon,
} from "@phosphor-icons/react";
import {
  AnalisisKpiCard,
  type VariacionKpiBadge,
} from "@/components/analisis/analisisKpiCard";
import type { IndicadoresDashboard } from "@/types/dashboard";
import { formatearMonedaDashboard } from "./dashboardUtils";

interface DashboardKpisProps {
  indicadores: IndicadoresDashboard;
}

export function DashboardKpis({ indicadores }: DashboardKpisProps) {
  const {
    mesActualEtiqueta,
    gastoMesActual,
    gastoPagadoMes,
    variacionMesAnteriorPct,
    etiquetaReferenciaMes,
    gastosRegistradosMes,
    proveedoresActivosMes,
    pagosPendientesCantidad,
    pagosPendientesMonto,
    presupuesto,
  } = indicadores;

  const variacionMesBadge: VariacionKpiBadge | null =
    variacionMesAnteriorPct !== null && etiquetaReferenciaMes
      ? {
          porcentaje: variacionMesAnteriorPct,
          diferenciaTexto: `Variación en ${mesActualEtiqueta}`,
          etiquetaReferencia: etiquetaReferenciaMes,
        }
      : null;

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4 w-full max-w-full">
      {/* 1. Gasto del mes */}
      <AnalisisKpiCard
        titulo="Gasto del Mes"
        valor={formatearMonedaDashboard(gastoMesActual)}
        variacion={variacionMesBadge}
        icono={CurrencyDollarIcon}
        acentoClase="bg-emerald-500"
        iconoClase="bg-emerald-500/10 text-emerald-600 ring-emerald-500/20"
        detalle={
          gastosRegistradosMes > 0 ? (
            <>
              <CheckCircleIcon
                className="size-3.5 text-emerald-600 shrink-0"
                weight="fill"
              />
              <span className="truncate">
                {formatearMonedaDashboard(gastoPagadoMes)} liquidado en{" "}
                {mesActualEtiqueta.toLowerCase()}
              </span>
            </>
          ) : (
            <span className="truncate">
              Sin gastos registrados en {mesActualEtiqueta.toLowerCase()}
            </span>
          )
        }
      />

      {/* 2. Gastos registrados */}
      <AnalisisKpiCard
        titulo="Gastos Registrados"
        valor={String(gastosRegistradosMes)}
        subvalor={
          gastosRegistradosMes === 1 ? "ticket este mes" : "tickets este mes"
        }
        icono={ReceiptIcon}
        acentoClase="bg-primary"
        iconoClase="bg-primary/10 text-primary ring-primary/20"
        detalle={
          <span className="truncate">
            {gastosRegistradosMes > 0
              ? `${mesActualEtiqueta} · ${proveedoresActivosMes} ${proveedoresActivosMes === 1 ? "proveedor" : "proveedores"}`
              : `Periodo actual: ${mesActualEtiqueta}`}
          </span>
        }
      />

      {/* 3. Pagos pendientes */}
      <AnalisisKpiCard
        titulo="Pagos Pendientes"
        valor={String(pagosPendientesCantidad)}
        subvalor={
          pagosPendientesCantidad === 1 ? "por liquidar" : "por liquidar"
        }
        icono={HourglassHighIcon}
        acentoClase={
          pagosPendientesCantidad > 0 ? "bg-amber-500" : "bg-emerald-500"
        }
        iconoClase={
          pagosPendientesCantidad > 0
            ? "bg-amber-500/10 text-amber-600 ring-amber-500/20"
            : "bg-emerald-500/10 text-emerald-600 ring-emerald-500/20"
        }
        detalle={
          pagosPendientesCantidad > 0 ? (
            <span className="truncate font-medium text-amber-700 dark:text-amber-400">
              {formatearMonedaDashboard(pagosPendientesMonto)} pendiente de pago
            </span>
          ) : (
            <>
              <CheckCircleIcon
                className="size-3.5 text-emerald-600 shrink-0"
                weight="fill"
              />
              <span className="truncate">Al corriente, sin adeudos</span>
            </>
          )
        }
      />

      {/* 4. Presupuesto disponible (sin simular datos cuando no está configurado) */}
      <AnalisisKpiCard
        titulo="Presupuesto Disponible"
        valor={
          presupuesto
            ? formatearMonedaDashboard(presupuesto.montoDisponible)
            : "Sin configurar"
        }
        icono={WalletIcon}
        acentoClase={presupuesto ? "bg-sky-500" : "bg-muted-foreground/35"}
        iconoClase={
          presupuesto
            ? "bg-sky-500/10 text-sky-600 ring-sky-500/20"
            : "bg-muted text-muted-foreground ring-border"
        }
        detalle={
          presupuesto ? (
            <span className="truncate">
              {presupuesto.porcentajeUtilizado.toFixed(1)}% utilizado de{" "}
              {formatearMonedaDashboard(presupuesto.presupuestoMensual)}
            </span>
          ) : (
            <span className="truncate">
              No hay presupuesto mensual establecido
            </span>
          )
        }
      />
    </div>
  );
}
