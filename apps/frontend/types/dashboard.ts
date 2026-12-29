import type {
  GastoProveedorAnalisis,
  PuntoPeriodoAnalisis,
  SegmentoTipoAnalisis,
} from "@/types/analisis";

/**
 * Contrato preparado para la integración futura del módulo de Presupuestos
 * en el backend (pendiente para la siguiente historia de usuario).
 * Cuando no existe presupuesto configurado, se maneja como `null` sin simular cifras.
 */
export type ResumenPresupuestoDashboard = {
  presupuestoMensual: number;
  gastoRealMes: number;
  montoDisponible: number;
  porcentajeUtilizado: number;
};

export type TipoAlertaDashboard =
  | "pago_pendiente"
  | "servicio_vencimiento"
  | "recurrente_vencimiento"
  | "presupuesto";

export type NivelAtencionDashboard = "critico" | "advertencia";

export type ElementoAtencionDashboard = {
  id: string;
  tipo: TipoAlertaDashboard;
  nivel: NivelAtencionDashboard;
  titulo: string;
  subtitulo: string;
  etiquetaEstado: string;
  monto?: number | null;
  href: string;
  ordenPrioridad: number;
};

export type IndicadoresDashboard = {
  mesActualEtiqueta: string;
  gastoMesActual: number;
  gastoPagadoMes: number;
  variacionMesAnteriorPct: number | null;
  etiquetaReferenciaMes: string | null;
  gastosRegistradosMes: number;
  proveedoresActivosMes: number;
  pagosPendientesCantidad: number;
  pagosPendientesMonto: number;
  presupuesto: ResumenPresupuestoDashboard | null;
};

export type DatosDashboard = {
  tieneDatosEnSistema: boolean;
  indicadores: IndicadoresDashboard;
  /** Últimos meses agrupados por el backend (máximo 6 meses para vista ejecutiva) */
  evolucionMensual: PuntoPeriodoAnalisis[];
  /** Principales destinos/proveedores de gasto del mes actual */
  distribucionProveedoresMes: GastoProveedorAnalisis[];
  /** Clasificación por método de pago del mes actual */
  distribucionMetodoMes: SegmentoTipoAnalisis[];
  /** Elementos reales que requieren seguimiento administrativo */
  elementosAtencion: ElementoAtencionDashboard[];
  resumenAtencion: {
    pagosPendientes: number;
    serviciosPorAtender: number;
    recurrentesPorAtender: number;
  };
};
