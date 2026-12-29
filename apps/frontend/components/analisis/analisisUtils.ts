import {
  FILTROS_ANALISIS_VACIOS,
  type AgrupacionPeriodoAnalisis,
  type FiltroEstadoAnalisis,
  type FiltroMetodoAnalisis,
  type FiltrosAnalisis,
  type ModoComparacionAnalisis,
  type PeriodoPresetAnalisis,
} from "@/types/analisis";

const MESES_CORTOS = [
  "ene",
  "feb",
  "mar",
  "abr",
  "may",
  "jun",
  "jul",
  "ago",
  "sep",
  "oct",
  "nov",
  "dic",
];

const FECHA_REGEX = /^\d{4}-\d{2}-\d{2}$/;
const MES_REGEX = /^\d{4}-(0[1-9]|1[0-2])$/;

const PERIODOS_VALIDOS: PeriodoPresetAnalisis[] = [
  "todos",
  "este_mes",
  "mes_anterior",
  "ultimos_30_dias",
  "ultimos_3_meses",
  "este_anio",
  "personalizado",
];

const AGRUPACIONES_VALIDAS: AgrupacionPeriodoAnalisis[] = [
  "auto",
  "dia",
  "semana",
  "mes",
  "anio",
];

export const ETIQUETAS_PERIODO_PRESET: Record<PeriodoPresetAnalisis, string> = {
  todos: "Todo el historial",
  este_mes: "Este mes",
  mes_anterior: "Mes anterior",
  ultimos_30_dias: "Últimos 30 días",
  ultimos_3_meses: "Últimos 3 meses",
  este_anio: "Este año",
  personalizado: "Rango personalizado",
};

// ---------------------------------------------------------------------------
// Formateadores visuales (solo presentación)
// ---------------------------------------------------------------------------

export function formatearMonedaAnalisis(cantidad: number): string {
  return new Intl.NumberFormat("es-MX", {
    style: "currency",
    currency: "MXN",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(Number.isFinite(cantidad) ? cantidad : 0);
}

export function formatearMonedaCompacta(cantidad: number): string {
  const valor = Number.isFinite(cantidad) ? cantidad : 0;
  const abs = Math.abs(valor);
  const signo = valor < 0 ? "-" : "";

  if (abs >= 1_000_000) {
    return `${signo}$${(abs / 1_000_000).toFixed(1)}M`;
  }
  if (abs >= 1_000) {
    const miles = abs / 1_000;
    return `${signo}$${miles >= 100 ? Math.round(miles) : miles.toFixed(1)}k`;
  }
  return `${signo}$${Math.round(abs)}`;
}

export function formatearDiferenciaMoneda(diferencia: number): string {
  if (diferencia > 0) return `+${formatearMonedaAnalisis(diferencia)}`;
  if (diferencia < 0) return `-${formatearMonedaAnalisis(Math.abs(diferencia))}`;
  return formatearMonedaAnalisis(0);
}

export function formatearPorcentaje(porcentaje: number, decimales = 1): string {
  const v = Number.isFinite(porcentaje) ? porcentaje : 0;
  return `${v.toFixed(decimales)}%`;
}

export function formatearVariacionPct(porcentaje: number | null): string {
  if (porcentaje === null || !Number.isFinite(porcentaje)) return "—";
  if (porcentaje > 0) return `+${porcentaje.toFixed(1)}%`;
  if (porcentaje < 0) return `${porcentaje.toFixed(1)}%`;
  return "0.0%";
}

function parsearFechaLocal(fechaIso: string): Date {
  const [y, m, d] = fechaIso.split("-").map(Number);
  return new Date(y, (m || 1) - 1, d || 1, 12, 0, 0, 0);
}

export function fechaAIsoLocal(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function sumarDiasIso(fechaIso: string, dias: number): string {
  const d = parsearFechaLocal(fechaIso);
  d.setDate(d.getDate() + dias);
  return fechaAIsoLocal(d);
}

export function formatearFechaCortaAnalisis(fechaIso: string): string {
  if (!FECHA_REGEX.test(fechaIso)) return fechaIso || "Sin fecha";
  const d = parsearFechaLocal(fechaIso);
  const dia = String(d.getDate()).padStart(2, "0");
  const mes = MESES_CORTOS[d.getMonth()] ?? "";
  return `${dia} ${mes} ${d.getFullYear()}`;
}

export function formatearRangoFechas(
  fechaInicio: string,
  fechaFin: string,
): string {
  if (fechaInicio && fechaFin) {
    if (fechaInicio === fechaFin) {
      return formatearFechaCortaAnalisis(fechaInicio);
    }
    return `${formatearFechaCortaAnalisis(fechaInicio)} – ${formatearFechaCortaAnalisis(fechaFin)}`;
  }
  if (fechaInicio) {
    return `Desde ${formatearFechaCortaAnalisis(fechaInicio)}`;
  }
  if (fechaFin) {
    return `Hasta ${formatearFechaCortaAnalisis(fechaFin)}`;
  }
  return "Todos los registros históricos";
}

// ---------------------------------------------------------------------------
// Presets de interfaz y sincronización con searchParams de la URL
// ---------------------------------------------------------------------------

export function calcularRangoPreset(
  preset: PeriodoPresetAnalisis,
  hoyIso: string,
): { fechaInicio: string; fechaFin: string } {
  const hoy = FECHA_REGEX.test(hoyIso)
    ? parsearFechaLocal(hoyIso)
    : new Date();
  const hoyNormalizado = fechaAIsoLocal(hoy);
  const anio = hoy.getFullYear();
  const mes = hoy.getMonth();

  switch (preset) {
    case "este_mes": {
      const inicio = new Date(anio, mes, 1, 12, 0, 0);
      return {
        fechaInicio: fechaAIsoLocal(inicio),
        fechaFin: hoyNormalizado,
      };
    }
    case "mes_anterior": {
      const inicio = new Date(anio, mes - 1, 1, 12, 0, 0);
      const fin = new Date(anio, mes, 0, 12, 0, 0);
      return {
        fechaInicio: fechaAIsoLocal(inicio),
        fechaFin: fechaAIsoLocal(fin),
      };
    }
    case "ultimos_30_dias":
      return {
        fechaInicio: sumarDiasIso(hoyNormalizado, -29),
        fechaFin: hoyNormalizado,
      };
    case "ultimos_3_meses": {
      const inicio = new Date(anio, mes - 2, 1, 12, 0, 0);
      return {
        fechaInicio: fechaAIsoLocal(inicio),
        fechaFin: hoyNormalizado,
      };
    }
    case "este_anio": {
      const inicio = new Date(anio, 0, 1, 12, 0, 0);
      return {
        fechaInicio: fechaAIsoLocal(inicio),
        fechaFin: hoyNormalizado,
      };
    }
    case "todos":
    case "personalizado":
    default:
      return { fechaInicio: "", fechaFin: "" };
  }
}

type SearchParamsLike = Record<string, string | string[] | undefined>;

function primerParam(valor: string | string[] | undefined): string {
  if (Array.isArray(valor)) return valor[0] ?? "";
  return valor ?? "";
}

export function filtrosAnalisisDesdeSearchParams(
  searchParams: SearchParamsLike,
  hoyIso: string,
): FiltrosAnalisis {
  const periodoRaw = primerParam(searchParams.periodo);
  const desdeRaw = primerParam(searchParams.desde);
  const hastaRaw = primerParam(searchParams.hasta);
  const proveedorRaw = primerParam(searchParams.proveedor);
  const metodoRaw = primerParam(searchParams.metodo);
  const estadoRaw = primerParam(searchParams.estado);
  const agruparRaw = primerParam(searchParams.agrupar);
  const modoCompRaw = primerParam(searchParams.modoComp);
  const mesActRaw = primerParam(searchParams.mesAct);
  const mesRefRaw = primerParam(searchParams.mesRef);

  const desdeValido = FECHA_REGEX.test(desdeRaw) ? desdeRaw : "";
  const hastaValido = FECHA_REGEX.test(hastaRaw) ? hastaRaw : "";

  let periodo: PeriodoPresetAnalisis = PERIODOS_VALIDOS.includes(
    periodoRaw as PeriodoPresetAnalisis,
  )
    ? (periodoRaw as PeriodoPresetAnalisis)
    : "todos";

  let fechaInicio = desdeValido;
  let fechaFin = hastaValido;

  if (periodo !== "todos" && periodo !== "personalizado") {
    const rango = calcularRangoPreset(periodo, hoyIso);
    fechaInicio = rango.fechaInicio;
    fechaFin = rango.fechaFin;
  } else if (periodo === "todos" && (desdeValido || hastaValido)) {
    periodo = "personalizado";
  } else if (periodo === "personalizado" && !desdeValido && !hastaValido) {
    periodo = "todos";
  }

  const metodoPago: FiltroMetodoAnalisis =
    metodoRaw === "efectivo" || metodoRaw === "transferencia"
      ? metodoRaw
      : "todos";

  const estadoPago: FiltroEstadoAnalisis =
    estadoRaw === "pagado" || estadoRaw === "pendiente" ? estadoRaw : "todos";

  const agrupacion: AgrupacionPeriodoAnalisis = AGRUPACIONES_VALIDAS.includes(
    agruparRaw as AgrupacionPeriodoAnalisis,
  )
    ? (agruparRaw as AgrupacionPeriodoAnalisis)
    : "auto";

  const modoComparacion: ModoComparacionAnalisis =
    modoCompRaw === "meses" ? "meses" : "automatico";

  return {
    periodo,
    fechaInicio,
    fechaFin,
    proveedorId: proveedorRaw || FILTROS_ANALISIS_VACIOS.proveedorId,
    metodoPago,
    estadoPago,
    agrupacion,
    modoComparacion,
    mesActualComparacion: MES_REGEX.test(mesActRaw) ? mesActRaw : "",
    mesReferenciaComparacion: MES_REGEX.test(mesRefRaw) ? mesRefRaw : "",
  };
}

export function filtrosAnalisisAQueryString(filtros: FiltrosAnalisis): string {
  const params = new URLSearchParams();

  if (filtros.periodo !== "todos") {
    params.set("periodo", filtros.periodo);
  }
  if (filtros.periodo === "personalizado") {
    if (filtros.fechaInicio) params.set("desde", filtros.fechaInicio);
    if (filtros.fechaFin) params.set("hasta", filtros.fechaFin);
  }
  if (filtros.proveedorId !== "todos") {
    params.set("proveedor", filtros.proveedorId);
  }
  if (filtros.metodoPago !== "todos") {
    params.set("metodo", filtros.metodoPago);
  }
  if (filtros.estadoPago !== "todos") {
    params.set("estado", filtros.estadoPago);
  }
  if (filtros.agrupacion !== "auto") {
    params.set("agrupar", filtros.agrupacion);
  }
  if (filtros.modoComparacion === "meses") {
    params.set("modoComp", "meses");
    if (filtros.mesActualComparacion) {
      params.set("mesAct", filtros.mesActualComparacion);
    }
    if (filtros.mesReferenciaComparacion) {
      params.set("mesRef", filtros.mesReferenciaComparacion);
    }
  }

  return params.toString();
}

export function hayFiltrosAnalisisActivos(filtros: FiltrosAnalisis): boolean {
  return (
    filtros.periodo !== "todos" ||
    filtros.fechaInicio !== "" ||
    filtros.fechaFin !== "" ||
    filtros.proveedorId !== "todos" ||
    filtros.metodoPago !== "todos" ||
    filtros.estadoPago !== "todos"
  );
}

export function esRangoFechasInvalidoAnalisis(
  filtros: FiltrosAnalisis,
): boolean {
  return Boolean(
    filtros.fechaInicio &&
      filtros.fechaFin &&
      filtros.fechaInicio > filtros.fechaFin,
  );
}

export function describirPeriodoSeleccionado(filtros: FiltrosAnalisis): string {
  const etiqueta = ETIQUETAS_PERIODO_PRESET[filtros.periodo];
  if (filtros.periodo === "todos" && !filtros.fechaInicio && !filtros.fechaFin) {
    return "Todo el historial registrado";
  }
  const rango = formatearRangoFechas(filtros.fechaInicio, filtros.fechaFin);
  if (filtros.periodo === "personalizado") {
    return rango;
  }
  return `${etiqueta} (${rango})`;
}
