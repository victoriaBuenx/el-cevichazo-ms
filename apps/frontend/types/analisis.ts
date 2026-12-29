import type { EstadoPago, MetodoPago } from "@/types/ticket";

export type PeriodoPresetAnalisis =
  | "todos"
  | "este_mes"
  | "mes_anterior"
  | "ultimos_30_dias"
  | "ultimos_3_meses"
  | "este_anio"
  | "personalizado";

export type AgrupacionPeriodoAnalisis =
  | "auto"
  | "dia"
  | "semana"
  | "mes"
  | "anio";

export type GranularidadPeriodo = "dia" | "semana" | "mes" | "anio";

export type DimensionTipoGasto = "metodo_pago" | "estado_pago";

export type FiltroMetodoAnalisis = "todos" | MetodoPago;

export type FiltroEstadoAnalisis = "todos" | EstadoPago;

export type ModoComparacionAnalisis = "automatico" | "meses";

export type FiltrosAnalisis = {
  periodo: PeriodoPresetAnalisis;
  fechaInicio: string; // YYYY-MM-DD o ""
  fechaFin: string; // YYYY-MM-DD o ""
  proveedorId: string; // "todos" o UUID
  metodoPago: FiltroMetodoAnalisis;
  estadoPago: FiltroEstadoAnalisis;
  agrupacion: AgrupacionPeriodoAnalisis;
  modoComparacion: ModoComparacionAnalisis;
  mesActualComparacion: string; // YYYY-MM o ""
  mesReferenciaComparacion: string; // YYYY-MM o ""
};

export const FILTROS_ANALISIS_VACIOS: FiltrosAnalisis = {
  periodo: "todos",
  fechaInicio: "",
  fechaFin: "",
  proveedorId: "todos",
  metodoPago: "todos",
  estadoPago: "todos",
  agrupacion: "auto",
  modoComparacion: "automatico",
  mesActualComparacion: "",
  mesReferenciaComparacion: "",
};

export type ProveedorDestacadoAnalisis = {
  proveedorId: string;
  proveedorNombre: string;
  total: number;
  cantidad: number;
  porcentaje: number;
};

export type IndicadoresAnalisis = {
  gastoTotal: number;
  gastoPagado: number;
  gastoPendiente: number;
  cantidadGastos: number;
  cantidadPagados: number;
  cantidadPendientes: number;
  gastoPromedio: number;
  gastoMaximo: number;
  gastoMinimo: number;
  totalProveedoresActivosEnPeriodo: number;
  proveedorMayorGasto: ProveedorDestacadoAnalisis | null;
};

export type PuntoPeriodoAnalisis = {
  key: string;
  label: string;
  labelCorto: string;
  fechaInicio: string;
  fechaFin: string;
  total: number;
  pagado: number;
  pendiente: number;
  cantidad: number;
  porcentaje: number;
  variacionBloquePrevioPct: number | null;
};

export type SegmentoTipoAnalisis = {
  id: string;
  label: string;
  descripcion: string;
  total: number;
  cantidad: number;
  promedio: number;
  porcentaje: number;
  strokeColor: string;
  dotClass: string;
  barClass: string;
  badgeClass: string;
};

export type GastoProveedorAnalisis = {
  proveedorId: string;
  proveedorNombre: string;
  total: number;
  pagado: number;
  pendiente: number;
  cantidad: number;
  promedio: number;
  porcentaje: number;
  proporcionSobreLider: number;
};

export type ResumenVentanaComparacion = {
  etiqueta: string;
  rangoTexto: string;
  fechaInicio: string;
  fechaFin: string;
  total: number;
  cantidad: number;
  promedio: number;
};

export type VariacionItemAnalisis = {
  id: string;
  nombre: string;
  montoActual: number;
  cantidadActual: number;
  montoReferencia: number;
  cantidadReferencia: number;
  diferenciaImporte: number;
  variacionPorcentaje: number | null;
  estadoVariacion:
    | "aumento"
    | "disminucion"
    | "sin_cambio"
    | "nuevo"
    | "sin_gasto_actual";
};

export type ComparacionPeriodosAnalisis = {
  suficienteInformacion: boolean;
  motivoInsuficiente: string | null;
  actual: ResumenVentanaComparacion | null;
  referencia: ResumenVentanaComparacion | null;
  diferenciaTotal: number;
  variacionTotalPct: number | null;
  diferenciaCantidad: number;
  variacionCantidadPct: number | null;
  diferenciaPromedio: number;
  variacionPromedioPct: number | null;
  porMetodoPago: VariacionItemAnalisis[];
  porEstadoPago: VariacionItemAnalisis[];
  porProveedor: VariacionItemAnalisis[];
};

export type OpcionMesAnalisis = {
  key: string; // YYYY-MM
  label: string; // ej. "Diciembre 2026"
  cantidad: number;
  total: number;
};

export type AnalisisGastosResultado = {
  tieneGastosRegistradosEnSistema: boolean;
  granularidadEfectiva: GranularidadPeriodo;
  indicadores: IndicadoresAnalisis;
  porPeriodo: PuntoPeriodoAnalisis[];
  porMetodoPago: SegmentoTipoAnalisis[];
  porEstadoPago: SegmentoTipoAnalisis[];
  porProveedor: GastoProveedorAnalisis[];
  mesesDisponibles: OpcionMesAnalisis[];
  comparacionAutomatica: ComparacionPeriodosAnalisis;
  comparacionActiva: ComparacionPeriodosAnalisis;
};

const COMPARACION_VACIA: ComparacionPeriodosAnalisis = {
  suficienteInformacion: false,
  motivoInsuficiente:
    "No existe información suficiente para realizar comparaciones entre periodos.",
  actual: null,
  referencia: null,
  diferenciaTotal: 0,
  variacionTotalPct: null,
  diferenciaCantidad: 0,
  variacionCantidadPct: null,
  diferenciaPromedio: 0,
  variacionPromedioPct: null,
  porMetodoPago: [],
  porEstadoPago: [],
  porProveedor: [],
};

export const ANALISIS_RESULTADO_VACIO: AnalisisGastosResultado = {
  tieneGastosRegistradosEnSistema: false,
  granularidadEfectiva: "mes",
  indicadores: {
    gastoTotal: 0,
    gastoPagado: 0,
    gastoPendiente: 0,
    cantidadGastos: 0,
    cantidadPagados: 0,
    cantidadPendientes: 0,
    gastoPromedio: 0,
    gastoMaximo: 0,
    gastoMinimo: 0,
    totalProveedoresActivosEnPeriodo: 0,
    proveedorMayorGasto: null,
  },
  porPeriodo: [],
  porMetodoPago: [],
  porEstadoPago: [],
  porProveedor: [],
  mesesDisponibles: [],
  comparacionAutomatica: COMPARACION_VACIA,
  comparacionActiva: COMPARACION_VACIA,
};
