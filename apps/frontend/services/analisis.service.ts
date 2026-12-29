import "server-only";

import { cookies } from "next/headers";
import { API_URL } from "@/lib/api";
import type {
  AgrupacionPeriodoAnalisis,
  AnalisisGastosResultado,
  ComparacionPeriodosAnalisis,
  FiltroEstadoAnalisis,
  FiltroMetodoAnalisis,
  FiltrosAnalisis,
  GranularidadPeriodo,
  ResumenVentanaComparacion,
  SegmentoTipoAnalisis,
  VariacionItemAnalisis,
} from "@/types/analisis";

type RawTopSupplier = {
  supplierId: string;
  supplierName: string;
  totalAmount: number;
  count: number;
  percentage: number;
};

type RawIndicators = {
  totalAmount: number;
  paidAmount: number;
  pendingAmount: number;
  totalCount: number;
  paidCount: number;
  pendingCount: number;
  averageAmount: number;
  maxAmount: number;
  minAmount: number;
  activeSuppliersCount: number;
  topSupplier?: RawTopSupplier | null;
};

type RawPeriodPoint = {
  periodKey: string;
  periodLabel: string;
  shortLabel: string;
  periodStart: string;
  periodEnd: string;
  totalAmount: number;
  paidAmount: number;
  pendingAmount: number;
  count: number;
  percentage: number;
  previousBucketVariationPct?: number | null;
};

type RawClassificationSlice = {
  id: string;
  label: string;
  description: string;
  totalAmount: number;
  count: number;
  averageAmount: number;
  percentage: number;
};

type RawSupplierExpense = {
  supplierId: string;
  supplierName: string;
  totalAmount: number;
  paidAmount: number;
  pendingAmount: number;
  count: number;
  averageAmount: number;
  percentage: number;
  proportionOfLeader: number;
};

type RawAvailableMonth = {
  key: string;
  label: string;
  count: number;
  totalAmount: number;
};

type RawComparisonWindow = {
  label: string;
  rangeText: string;
  startDate: string;
  endDate: string;
  totalAmount: number;
  count: number;
  averageAmount: number;
};

type RawVariationItem = {
  id: string;
  name: string;
  currentAmount: number;
  currentCount: number;
  referenceAmount: number;
  referenceCount: number;
  amountDifference: number;
  variationPct?: number | null;
  variationStatus: string;
};

type RawPeriodComparison = {
  hasSufficientData: boolean;
  insufficientDataReason?: string | null;
  currentWindow?: RawComparisonWindow | null;
  referenceWindow?: RawComparisonWindow | null;
  totalDifference: number;
  totalVariationPct?: number | null;
  countDifference: number;
  countVariationPct?: number | null;
  averageDifference: number;
  averageVariationPct?: number | null;
  byPaymentMethod?: RawVariationItem[];
  byPaymentStatus?: RawVariationItem[];
  bySupplier?: RawVariationItem[];
};

type RawExpenseAnalysisResponse = {
  hasAnyRegisteredExpenses: boolean;
  effectiveGroupBy: number | string;
  appliedStartDate?: string | null;
  appliedEndDate?: string | null;
  indicators: RawIndicators;
  byPeriod: RawPeriodPoint[];
  byPaymentMethod: RawClassificationSlice[];
  byPaymentStatus: RawClassificationSlice[];
  bySupplier: RawSupplierExpense[];
  availableMonths: RawAvailableMonth[];
  automaticComparison: RawPeriodComparison;
  activeComparison: RawPeriodComparison;
};

const GROUP_BY_BACKEND: Record<
  Exclude<AgrupacionPeriodoAnalisis, "auto">,
  string
> = {
  dia: "Day",
  semana: "Week",
  mes: "Month",
  anio: "Year",
};

const METODO_BACKEND: Record<Exclude<FiltroMetodoAnalisis, "todos">, string> = {
  efectivo: "Cash",
  transferencia: "Transfer",
};

const ESTADO_BACKEND: Record<Exclude<FiltroEstadoAnalisis, "todos">, string> = {
  pagado: "Paid",
  pendiente: "Pending",
};

function mapGranularidad(valor: number | string): GranularidadPeriodo {
  const v = String(valor).toLowerCase();
  if (v === "1" || v === "day") return "dia";
  if (v === "2" || v === "week") return "semana";
  if (v === "4" || v === "year") return "anio";
  return "mes";
}

function estiloSegmento(id: string): Pick<
  SegmentoTipoAnalisis,
  "strokeColor" | "dotClass" | "barClass" | "badgeClass"
> {
  if (id === "efectivo" || id === "pagado") {
    return {
      strokeColor: "#10b981",
      dotClass: "bg-emerald-500",
      barClass: "bg-emerald-500",
      badgeClass:
        "bg-emerald-100 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-400",
    };
  }
  if (id === "pendiente") {
    return {
      strokeColor: "#f59e0b",
      dotClass: "bg-amber-500",
      barClass: "bg-amber-500",
      badgeClass:
        "bg-amber-100 text-amber-800 dark:bg-amber-950/50 dark:text-amber-400",
    };
  }
  return {
    strokeColor: "#4f46e5",
    dotClass: "bg-indigo-600 dark:bg-indigo-400",
    barClass: "bg-indigo-600 dark:bg-indigo-500",
    badgeClass:
      "bg-indigo-100 text-indigo-700 dark:bg-indigo-950/50 dark:text-indigo-300",
  };
}

function mapSegmento(raw: RawClassificationSlice): SegmentoTipoAnalisis {
  return {
    id: raw.id,
    label: raw.label,
    descripcion: raw.description,
    total: Number(raw.totalAmount),
    cantidad: Number(raw.count),
    promedio: Number(raw.averageAmount),
    porcentaje: Number(raw.percentage),
    ...estiloSegmento(raw.id),
  };
}

function mapVentana(
  raw?: RawComparisonWindow | null,
): ResumenVentanaComparacion | null {
  if (!raw) return null;
  return {
    etiqueta: raw.label,
    rangoTexto: raw.rangeText,
    fechaInicio: raw.startDate.split("T")[0] ?? raw.startDate,
    fechaFin: raw.endDate.split("T")[0] ?? raw.endDate,
    total: Number(raw.totalAmount),
    cantidad: Number(raw.count),
    promedio: Number(raw.averageAmount),
  };
}

function mapEstadoVariacion(
  status: string,
): VariacionItemAnalisis["estadoVariacion"] {
  if (
    status === "aumento" ||
    status === "disminucion" ||
    status === "nuevo" ||
    status === "sin_gasto_actual"
  ) {
    return status;
  }
  return "sin_cambio";
}

function mapVariacionItem(raw: RawVariationItem): VariacionItemAnalisis {
  return {
    id: raw.id,
    nombre: raw.name,
    montoActual: Number(raw.currentAmount),
    cantidadActual: Number(raw.currentCount),
    montoReferencia: Number(raw.referenceAmount),
    cantidadReferencia: Number(raw.referenceCount),
    diferenciaImporte: Number(raw.amountDifference),
    variacionPorcentaje:
      raw.variationPct !== null && raw.variationPct !== undefined
        ? Number(raw.variationPct)
        : null,
    estadoVariacion: mapEstadoVariacion(raw.variationStatus),
  };
}

function mapComparacion(raw: RawPeriodComparison): ComparacionPeriodosAnalisis {
  return {
    suficienteInformacion: Boolean(raw.hasSufficientData),
    motivoInsuficiente: raw.insufficientDataReason ?? null,
    actual: mapVentana(raw.currentWindow),
    referencia: mapVentana(raw.referenceWindow),
    diferenciaTotal: Number(raw.totalDifference),
    variacionTotalPct:
      raw.totalVariationPct !== null && raw.totalVariationPct !== undefined
        ? Number(raw.totalVariationPct)
        : null,
    diferenciaCantidad: Number(raw.countDifference),
    variacionCantidadPct:
      raw.countVariationPct !== null && raw.countVariationPct !== undefined
        ? Number(raw.countVariationPct)
        : null,
    diferenciaPromedio: Number(raw.averageDifference),
    variacionPromedioPct:
      raw.averageVariationPct !== null && raw.averageVariationPct !== undefined
        ? Number(raw.averageVariationPct)
        : null,
    porMetodoPago: (raw.byPaymentMethod ?? []).map(mapVariacionItem),
    porEstadoPago: (raw.byPaymentStatus ?? []).map(mapVariacionItem),
    porProveedor: (raw.bySupplier ?? []).map(mapVariacionItem),
  };
}

function construirQueryAnalisis(filtros: Partial<FiltrosAnalisis>): string {
  const params = new URLSearchParams();

  if (filtros.periodo) {
    params.set("preset", filtros.periodo);
  }
  if (filtros.fechaInicio) {
    params.set("startDate", filtros.fechaInicio);
  }
  if (filtros.fechaFin) {
    params.set("endDate", filtros.fechaFin);
  }
  if (filtros.proveedorId && filtros.proveedorId !== "todos") {
    params.set("supplierId", filtros.proveedorId);
  }
  if (filtros.metodoPago && filtros.metodoPago !== "todos") {
    params.set("paymentMethod", METODO_BACKEND[filtros.metodoPago]);
  }
  if (filtros.estadoPago && filtros.estadoPago !== "todos") {
    params.set("paymentStatus", ESTADO_BACKEND[filtros.estadoPago]);
  }
  if (filtros.agrupacion && filtros.agrupacion !== "auto") {
    params.set("groupBy", GROUP_BY_BACKEND[filtros.agrupacion]);
  }
  if (filtros.modoComparacion) {
    params.set("comparisonMode", filtros.modoComparacion);
  }
  if (filtros.modoComparacion === "meses") {
    if (filtros.mesActualComparacion) {
      params.set("compareMonth", filtros.mesActualComparacion);
    }
    if (filtros.mesReferenciaComparacion) {
      params.set("referenceMonth", filtros.mesReferenciaComparacion);
    }
  }

  const qs = params.toString();
  return qs ? `?${qs}` : "";
}

export async function getAnalisisGastos(
  filtros: Partial<FiltrosAnalisis> = {},
): Promise<AnalisisGastosResultado> {
  const cookieStore = await cookies();
  const accessToken = cookieStore.get("access_token")?.value;

  if (!accessToken) {
    throw new Error("No hay una sesión autenticada.");
  }

  const response = await fetch(
    `${API_URL}/api/expense-analytics${construirQueryAnalisis(filtros)}`,
    {
      method: "GET",
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
      cache: "no-store",
    },
  );

  if (response.status === 400) {
    const errorData = await response.json().catch(() => null);
    throw new Error(
      errorData?.message || "Los criterios de consulta de análisis no son válidos.",
    );
  }

  if (!response.ok) {
    throw new Error(`Error al consultar el análisis de gastos: ${response.status}`);
  }

  const raw = (await response.json()) as RawExpenseAnalysisResponse;
  const ind = raw.indicators;

  return {
    tieneGastosRegistradosEnSistema: Boolean(raw.hasAnyRegisteredExpenses),
    granularidadEfectiva: mapGranularidad(raw.effectiveGroupBy),
    indicadores: {
      gastoTotal: Number(ind.totalAmount),
      gastoPagado: Number(ind.paidAmount),
      gastoPendiente: Number(ind.pendingAmount),
      cantidadGastos: Number(ind.totalCount),
      cantidadPagados: Number(ind.paidCount),
      cantidadPendientes: Number(ind.pendingCount),
      gastoPromedio: Number(ind.averageAmount),
      gastoMaximo: Number(ind.maxAmount),
      gastoMinimo: Number(ind.minAmount),
      totalProveedoresActivosEnPeriodo: Number(ind.activeSuppliersCount),
      proveedorMayorGasto: ind.topSupplier
        ? {
            proveedorId: ind.topSupplier.supplierId,
            proveedorNombre: ind.topSupplier.supplierName,
            total: Number(ind.topSupplier.totalAmount),
            cantidad: Number(ind.topSupplier.count),
            porcentaje: Number(ind.topSupplier.percentage),
          }
        : null,
    },
    porPeriodo: (raw.byPeriod ?? []).map((p) => ({
      key: p.periodKey,
      label: p.periodLabel,
      labelCorto: p.shortLabel,
      fechaInicio: p.periodStart.split("T")[0] ?? p.periodStart,
      fechaFin: p.periodEnd.split("T")[0] ?? p.periodEnd,
      total: Number(p.totalAmount),
      pagado: Number(p.paidAmount),
      pendiente: Number(p.pendingAmount),
      cantidad: Number(p.count),
      porcentaje: Number(p.percentage),
      variacionBloquePrevioPct:
        p.previousBucketVariationPct !== null &&
        p.previousBucketVariationPct !== undefined
          ? Number(p.previousBucketVariationPct)
          : null,
    })),
    porMetodoPago: (raw.byPaymentMethod ?? []).map(mapSegmento),
    porEstadoPago: (raw.byPaymentStatus ?? []).map(mapSegmento),
    porProveedor: (raw.bySupplier ?? []).map((s) => ({
      proveedorId: s.supplierId,
      proveedorNombre: s.supplierName,
      total: Number(s.totalAmount),
      pagado: Number(s.paidAmount),
      pendiente: Number(s.pendingAmount),
      cantidad: Number(s.count),
      promedio: Number(s.averageAmount),
      porcentaje: Number(s.percentage),
      proporcionSobreLider: Number(s.proportionOfLeader),
    })),
    mesesDisponibles: (raw.availableMonths ?? []).map((m) => ({
      key: m.key,
      label: m.label,
      cantidad: Number(m.count),
      total: Number(m.totalAmount),
    })),
    comparacionAutomatica: mapComparacion(raw.automaticComparison),
    comparacionActiva: mapComparacion(raw.activeComparison),
  };
}
