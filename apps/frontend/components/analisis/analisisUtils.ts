import {
  FILTROS_ANALISIS_VACIOS,
  type AgrupacionPeriodoAnalisis,
  type ComparacionPeriodosAnalisis,
  type DimensionTipoGasto,
  type FiltroEstadoAnalisis,
  type FiltroMetodoAnalisis,
  type FiltrosAnalisis,
  type GastoProveedorAnalisis,
  type GranularidadPeriodo,
  type IndicadoresAnalisis,
  type ModoComparacionAnalisis,
  type OpcionMesAnalisis,
  type PeriodoPresetAnalisis,
  type ProveedorDestacadoAnalisis,
  type PuntoPeriodoAnalisis,
  type ResumenVentanaComparacion,
  type SegmentoTipoAnalisis,
  type VariacionItemAnalisis,
} from "@/types/analisis";
import type { Proveedor } from "@/types/proveedor";
import type { Ticket } from "@/types/ticket";

const MESES_LARGOS = [
  "Enero",
  "Febrero",
  "Marzo",
  "Abril",
  "Mayo",
  "Junio",
  "Julio",
  "Agosto",
  "Septiembre",
  "Octubre",
  "Noviembre",
  "Diciembre",
];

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
// Formateadores numéricos y de fechas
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

export function normalizarFechaTicket(fecha?: string | null): string {
  if (!fecha) return "";
  const solo = fecha.split("T")[0] ?? "";
  return FECHA_REGEX.test(solo) ? solo : "";
}

export function parsearFechaLocal(fechaIso: string): Date {
  const [y, m, d] = fechaIso.split("-").map(Number);
  return new Date(y, (m || 1) - 1, d || 1, 12, 0, 0, 0);
}

export function fechaAIsoLocal(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function sumarDiasIso(fechaIso: string, dias: number): string {
  const d = parsearFechaLocal(fechaIso);
  d.setDate(d.getDate() + dias);
  return fechaAIsoLocal(d);
}

export function diferenciaDiasInclusiva(
  fechaInicio: string,
  fechaFin: string,
): number {
  const inicio = parsearFechaLocal(fechaInicio);
  const fin = parsearFechaLocal(fechaFin);
  const diffMs = fin.getTime() - inicio.getTime();
  return Math.max(1, Math.round(diffMs / 86_400_000) + 1);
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

export function etiquetaMesClave(claveMes: string): string {
  const [yStr, mStr] = claveMes.split("-");
  const mesIdx = Number(mStr) - 1;
  const nombreMes = MESES_LARGOS[mesIdx] ?? mStr;
  return `${nombreMes} ${yStr}`;
}

export function rangoDeClaveMes(claveMes: string): {
  fechaInicio: string;
  fechaFin: string;
} {
  const [y, m] = claveMes.split("-").map(Number);
  const inicio = new Date(y, m - 1, 1, 12, 0, 0);
  const fin = new Date(y, m, 0, 12, 0, 0);
  return {
    fechaInicio: fechaAIsoLocal(inicio),
    fechaFin: fechaAIsoLocal(fin),
  };
}

// ---------------------------------------------------------------------------
// Presets de periodo y sincronización con searchParams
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
    case "ultimos_30_dias": {
      return {
        fechaInicio: sumarDiasIso(hoyNormalizado, -29),
        fechaFin: hoyNormalizado,
      };
    }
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

  return {
    periodo,
    fechaInicio,
    fechaFin,
    proveedorId: proveedorRaw || FILTROS_ANALISIS_VACIOS.proveedorId,
    metodoPago,
    estadoPago,
    agrupacion,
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

// ---------------------------------------------------------------------------
// Filtrado de gastos reales (Tickets)
// ---------------------------------------------------------------------------

export function resolverNombreProveedor(
  ticket: Ticket,
  mapaProveedores: Map<string, string>,
): string {
  if (ticket.proveedorId && mapaProveedores.has(ticket.proveedorId)) {
    return mapaProveedores.get(ticket.proveedorId) || ticket.proveedorNombre;
  }
  return ticket.proveedorNombre || "Proveedor";
}

export function filtrarTicketsSinFecha(
  tickets: Ticket[],
  proveedorId: string,
  metodoPago: FiltroMetodoAnalisis,
  estadoPago: FiltroEstadoAnalisis,
): Ticket[] {
  return tickets.filter((t) => {
    if (proveedorId !== "todos" && t.proveedorId !== proveedorId) {
      return false;
    }
    if (metodoPago !== "todos" && t.metodoPago !== metodoPago) {
      return false;
    }
    if (estadoPago !== "todos" && t.estadoPago !== estadoPago) {
      return false;
    }
    return true;
  });
}

export function filtrarTicketsAnalisis(
  tickets: Ticket[],
  filtros: FiltrosAnalisis,
): Ticket[] {
  if (esRangoFechasInvalidoAnalisis(filtros)) {
    return [];
  }

  return filtrarTicketsSinFecha(
    tickets,
    filtros.proveedorId,
    filtros.metodoPago,
    filtros.estadoPago,
  ).filter((t) => {
    const fecha = normalizarFechaTicket(t.fecha) || normalizarFechaTicket(t.createdAt);
    if (filtros.fechaInicio && (!fecha || fecha < filtros.fechaInicio)) {
      return false;
    }
    if (filtros.fechaFin && (!fecha || fecha > filtros.fechaFin)) {
      return false;
    }
    return true;
  });
}

// ---------------------------------------------------------------------------
// 1. Indicadores KPI
// ---------------------------------------------------------------------------

export function calcularIndicadoresAnalisis(
  tickets: Ticket[],
  proveedores: Proveedor[],
): IndicadoresAnalisis {
  const mapaProveedores = new Map(proveedores.map((p) => [p.id, p.name]));

  if (tickets.length === 0) {
    return {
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
    };
  }

  let gastoTotal = 0;
  let gastoPagado = 0;
  let gastoPendiente = 0;
  let cantidadPagados = 0;
  let cantidadPendientes = 0;
  let gastoMaximo = -Infinity;
  let gastoMinimo = Infinity;

  const acumuladoProveedor = new Map<
    string,
    { nombre: string; total: number; cantidad: number }
  >();

  for (const t of tickets) {
    const importe = Number.isFinite(t.importe) ? t.importe : 0;
    gastoTotal += importe;

    if (t.estadoPago === "pagado") {
      gastoPagado += importe;
      cantidadPagados += 1;
    } else {
      gastoPendiente += importe;
      cantidadPendientes += 1;
    }

    if (importe > gastoMaximo) gastoMaximo = importe;
    if (importe < gastoMinimo) gastoMinimo = importe;

    const idProv = t.proveedorId || "__desconocido__";
    const actual = acumuladoProveedor.get(idProv);
    if (actual) {
      actual.total += importe;
      actual.cantidad += 1;
    } else {
      acumuladoProveedor.set(idProv, {
        nombre: resolverNombreProveedor(t, mapaProveedores),
        total: importe,
        cantidad: 1,
      });
    }
  }

  let lider: ProveedorDestacadoAnalisis | null = null;
  for (const [proveedorId, info] of acumuladoProveedor.entries()) {
    if (!lider || info.total > lider.total) {
      lider = {
        proveedorId,
        proveedorNombre: info.nombre,
        total: info.total,
        cantidad: info.cantidad,
        porcentaje: gastoTotal > 0 ? (info.total / gastoTotal) * 100 : 0,
      };
    }
  }

  return {
    gastoTotal,
    gastoPagado,
    gastoPendiente,
    cantidadGastos: tickets.length,
    cantidadPagados,
    cantidadPendientes,
    gastoPromedio: gastoTotal / tickets.length,
    gastoMaximo: Number.isFinite(gastoMaximo) ? gastoMaximo : 0,
    gastoMinimo: Number.isFinite(gastoMinimo) ? gastoMinimo : 0,
    totalProveedoresActivosEnPeriodo: acumuladoProveedor.size,
    proveedorMayorGasto: lider,
  };
}

// ---------------------------------------------------------------------------
// 2. Distribución por tipo/clasificación y por proveedor
// ---------------------------------------------------------------------------

export function calcularDistribucionTipo(
  tickets: Ticket[],
  dimension: DimensionTipoGasto,
): SegmentoTipoAnalisis[] {
  const gastoTotal = tickets.reduce(
    (acc, t) => acc + (Number.isFinite(t.importe) ? t.importe : 0),
    0,
  );

  if (dimension === "metodo_pago") {
    const efectivo = tickets.filter((t) => t.metodoPago === "efectivo");
    const transferencia = tickets.filter(
      (t) => t.metodoPago === "transferencia",
    );

    const totalEfectivo = efectivo.reduce((a, t) => a + t.importe, 0);
    const totalTransferencia = transferencia.reduce((a, t) => a + t.importe, 0);

    return [
      {
        id: "efectivo",
        label: "Efectivo",
        descripcion: "Pagos directos realizados desde caja",
        total: totalEfectivo,
        cantidad: efectivo.length,
        promedio: efectivo.length > 0 ? totalEfectivo / efectivo.length : 0,
        porcentaje: gastoTotal > 0 ? (totalEfectivo / gastoTotal) * 100 : 0,
        strokeColor: "#10b981", // emerald-500
        dotClass: "bg-emerald-500",
        barClass: "bg-emerald-500",
        badgeClass:
          "bg-emerald-100 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-400",
      },
      {
        id: "transferencia",
        label: "Transferencia bancaria",
        descripcion: "Pagos vía SPEI o transferencia electrónica",
        total: totalTransferencia,
        cantidad: transferencia.length,
        promedio:
          transferencia.length > 0
            ? totalTransferencia / transferencia.length
            : 0,
        porcentaje:
          gastoTotal > 0 ? (totalTransferencia / gastoTotal) * 100 : 0,
        strokeColor: "#4f46e5", // indigo-600 / primary
        dotClass: "bg-indigo-600 dark:bg-indigo-400",
        barClass: "bg-indigo-600 dark:bg-indigo-500",
        badgeClass:
          "bg-indigo-100 text-indigo-700 dark:bg-indigo-950/50 dark:text-indigo-300",
      },
    ].sort((a, b) => b.total - a.total);
  }

  const pagados = tickets.filter((t) => t.estadoPago === "pagado");
  const pendientes = tickets.filter((t) => t.estadoPago === "pendiente");

  const totalPagados = pagados.reduce((a, t) => a + t.importe, 0);
  const totalPendientes = pendientes.reduce((a, t) => a + t.importe, 0);

  return [
    {
      id: "pagado",
      label: "Liquidados (Pagados)",
      descripcion: "Gastos ya cubiertos en efectivo o SPEI",
      total: totalPagados,
      cantidad: pagados.length,
      promedio: pagados.length > 0 ? totalPagados / pagados.length : 0,
      porcentaje: gastoTotal > 0 ? (totalPagados / gastoTotal) * 100 : 0,
      strokeColor: "#10b981", // emerald-500
      dotClass: "bg-emerald-500",
      barClass: "bg-emerald-500",
      badgeClass:
        "bg-emerald-100 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-400",
    },
    {
      id: "pendiente",
      label: "Pendientes de pago",
      descripcion: "Tickets registrados en espera de liquidación",
      total: totalPendientes,
      cantidad: pendientes.length,
      promedio: pendientes.length > 0 ? totalPendientes / pendientes.length : 0,
      porcentaje: gastoTotal > 0 ? (totalPendientes / gastoTotal) * 100 : 0,
      strokeColor: "#f59e0b", // amber-500
      dotClass: "bg-amber-500",
      barClass: "bg-amber-500",
      badgeClass:
        "bg-amber-100 text-amber-800 dark:bg-amber-950/50 dark:text-amber-400",
    },
  ].sort((a, b) => b.total - a.total);
}

export function calcularGastosPorProveedor(
  tickets: Ticket[],
  proveedores: Proveedor[],
): GastoProveedorAnalisis[] {
  if (tickets.length === 0) return [];

  const mapaProveedores = new Map(proveedores.map((p) => [p.id, p.name]));
  const gastoTotal = tickets.reduce(
    (acc, t) => acc + (Number.isFinite(t.importe) ? t.importe : 0),
    0,
  );

  const grupos = new Map<
    string,
    {
      nombre: string;
      total: number;
      pagado: number;
      pendiente: number;
      cantidad: number;
    }
  >();

  for (const t of tickets) {
    const id = t.proveedorId || "__desconocido__";
    const importe = Number.isFinite(t.importe) ? t.importe : 0;
    const grupo = grupos.get(id);

    if (grupo) {
      grupo.total += importe;
      grupo.cantidad += 1;
      if (t.estadoPago === "pagado") grupo.pagado += importe;
      else grupo.pendiente += importe;
    } else {
      grupos.set(id, {
        nombre: resolverNombreProveedor(t, mapaProveedores),
        total: importe,
        pagado: t.estadoPago === "pagado" ? importe : 0,
        pendiente: t.estadoPago === "pendiente" ? importe : 0,
        cantidad: 1,
      });
    }
  }

  const ordenados = Array.from(grupos.entries())
    .map(([proveedorId, g]) => ({
      proveedorId,
      proveedorNombre: g.nombre,
      total: g.total,
      pagado: g.pagado,
      pendiente: g.pendiente,
      cantidad: g.cantidad,
      promedio: g.cantidad > 0 ? g.total / g.cantidad : 0,
      porcentaje: gastoTotal > 0 ? (g.total / gastoTotal) * 100 : 0,
      proporcionSobreLider: 0,
    }))
    .sort(
      (a, b) =>
        b.total - a.total ||
        a.proveedorNombre.localeCompare(b.proveedorNombre, "es"),
    );

  const maxProveedor = ordenados[0]?.total ?? 0;
  return ordenados.map((item) => ({
    ...item,
    proporcionSobreLider:
      maxProveedor > 0 ? (item.total / maxProveedor) * 100 : 0,
  }));
}

// ---------------------------------------------------------------------------
// 3. Agrupación temporal por periodo (Día, Semana ISO, Mes, Año)
// ---------------------------------------------------------------------------

function obtenerSemanaIso(fechaIso: string): {
  key: string;
  label: string;
  labelCorto: string;
  fechaInicio: string;
  fechaFin: string;
} {
  const fecha = parsearFechaLocal(fechaIso);
  const diaSemana = (fecha.getDay() + 6) % 7; // Lunes = 0 ... Domingo = 6
  const lunes = new Date(
    fecha.getFullYear(),
    fecha.getMonth(),
    fecha.getDate() - diaSemana,
    12,
    0,
    0,
  );
  const jueves = new Date(
    lunes.getFullYear(),
    lunes.getMonth(),
    lunes.getDate() + 3,
    12,
    0,
    0,
  );
  const domingo = new Date(
    lunes.getFullYear(),
    lunes.getMonth(),
    lunes.getDate() + 6,
    12,
    0,
    0,
  );

  const isoAnio = jueves.getFullYear();
  const primerJueves = new Date(isoAnio, 0, 4, 12, 0, 0);
  const diaPrimerJueves = (primerJueves.getDay() + 6) % 7;
  const lunesSemana1 = new Date(
    isoAnio,
    0,
    4 - diaPrimerJueves,
    12,
    0,
    0,
  );
  const numSemana =
    Math.round((lunes.getTime() - lunesSemana1.getTime()) / (7 * 86_400_000)) +
    1;

  const semStr = String(numSemana).padStart(2, "0");
  const dIni = String(lunes.getDate()).padStart(2, "0");
  const mIni = MESES_CORTOS[lunes.getMonth()] ?? "";
  const dFin = String(domingo.getDate()).padStart(2, "0");
  const mFin = MESES_CORTOS[domingo.getMonth()] ?? "";

  return {
    key: `${isoAnio}-W${semStr}`,
    label: `Semana ${semStr} (${dIni} ${mIni} – ${dFin} ${mFin} ${domingo.getFullYear()})`,
    labelCorto: `${dIni} ${mIni}`,
    fechaInicio: fechaAIsoLocal(lunes),
    fechaFin: fechaAIsoLocal(domingo),
  };
}

function crearMetaBucket(
  fechaIso: string,
  granularidad: GranularidadPeriodo,
): {
  key: string;
  label: string;
  labelCorto: string;
  fechaInicio: string;
  fechaFin: string;
} {
  const d = parsearFechaLocal(fechaIso);
  const anio = d.getFullYear();
  const mes = d.getMonth();
  const dia = d.getDate();

  switch (granularidad) {
    case "dia": {
      const diaStr = String(dia).padStart(2, "0");
      const mesCorto = MESES_CORTOS[mes] ?? "";
      return {
        key: fechaIso,
        label: `${diaStr} ${mesCorto} ${anio}`,
        labelCorto: `${diaStr} ${mesCorto}`,
        fechaInicio: fechaIso,
        fechaFin: fechaIso,
      };
    }
    case "semana":
      return obtenerSemanaIso(fechaIso);

    case "anio": {
      const key = String(anio);
      return {
        key,
        label: `Año ${key}`,
        labelCorto: key,
        fechaInicio: `${key}-01-01`,
        fechaFin: `${key}-12-31`,
      };
    }

    case "mes":
    default: {
      const mesNum = String(mes + 1).padStart(2, "0");
      const key = `${anio}-${mesNum}`;
      const inicio = new Date(anio, mes, 1, 12, 0, 0);
      const fin = new Date(anio, mes + 1, 0, 12, 0, 0);
      const mesCorto = MESES_CORTOS[mes] ?? "";
      const mesLargo = MESES_LARGOS[mes] ?? "";
      return {
        key,
        label: `${mesLargo} ${anio}`,
        labelCorto: `${mesCorto.charAt(0).toUpperCase() + mesCorto.slice(1)} ${String(anio).slice(-2)}`,
        fechaInicio: fechaAIsoLocal(inicio),
        fechaFin: fechaAIsoLocal(fin),
      };
    }
  }
}

export function resolverGranularidadEfectiva(
  agrupacion: AgrupacionPeriodoAnalisis,
  filtros: FiltrosAnalisis,
  tickets: Ticket[],
): GranularidadPeriodo {
  if (agrupacion !== "auto") {
    return agrupacion;
  }

  let minFecha = filtros.fechaInicio;
  let maxFecha = filtros.fechaFin;

  if (!minFecha || !maxFecha) {
    for (const t of tickets) {
      const f = normalizarFechaTicket(t.fecha) || normalizarFechaTicket(t.createdAt);
      if (!f) continue;
      if (!minFecha || f < minFecha) minFecha = f;
      if (!maxFecha || f > maxFecha) maxFecha = f;
    }
  }

  if (!minFecha || !maxFecha) return "mes";

  const dias = diferenciaDiasInclusiva(minFecha, maxFecha);
  if (dias <= 31) return "dia";
  if (dias <= 120) return "semana";
  if (dias <= 900) return "mes";
  return "anio";
}

function generarBucketsContinuos(
  inicioIso: string,
  finIso: string,
  granularidad: GranularidadPeriodo,
): Map<
  string,
  {
    label: string;
    labelCorto: string;
    fechaInicio: string;
    fechaFin: string;
    total: number;
    pagado: number;
    pendiente: number;
    cantidad: number;
  }
> {
  const mapa = new Map<
    string,
    {
      label: string;
      labelCorto: string;
      fechaInicio: string;
      fechaFin: string;
      total: number;
      pagado: number;
      pendiente: number;
      cantidad: number;
    }
  >();

  if (!inicioIso || !finIso || inicioIso > finIso) return mapa;

  const dias = diferenciaDiasInclusiva(inicioIso, finIso);
  if (granularidad === "dia" && dias <= 35) {
    let cursor = inicioIso;
    while (cursor <= finIso) {
      const meta = crearMetaBucket(cursor, "dia");
      mapa.set(meta.key, {
        ...meta,
        total: 0,
        pagado: 0,
        pendiente: 0,
        cantidad: 0,
      });
      cursor = sumarDiasIso(cursor, 1);
    }
  } else if (granularidad === "semana" && dias <= 140) {
    let cursor = crearMetaBucket(inicioIso, "semana").fechaInicio;
    while (cursor <= finIso) {
      const meta = crearMetaBucket(cursor, "semana");
      mapa.set(meta.key, {
        ...meta,
        total: 0,
        pagado: 0,
        pendiente: 0,
        cantidad: 0,
      });
      cursor = sumarDiasIso(cursor, 7);
    }
  } else if (granularidad === "mes" && dias <= 760) {
    const ini = parsearFechaLocal(inicioIso);
    const fin = parsearFechaLocal(finIso);
    let cursor = new Date(ini.getFullYear(), ini.getMonth(), 1, 12, 0, 0);
    const limite = new Date(fin.getFullYear(), fin.getMonth(), 1, 12, 0, 0);

    while (cursor.getTime() <= limite.getTime()) {
      const meta = crearMetaBucket(fechaAIsoLocal(cursor), "mes");
      mapa.set(meta.key, {
        ...meta,
        total: 0,
        pagado: 0,
        pendiente: 0,
        cantidad: 0,
      });
      cursor = new Date(
        cursor.getFullYear(),
        cursor.getMonth() + 1,
        1,
        12,
        0,
        0,
      );
    }
  }

  return mapa;
}

export function agruparTicketsPorPeriodo(
  tickets: Ticket[],
  granularidad: GranularidadPeriodo,
  filtros: FiltrosAnalisis,
): PuntoPeriodoAnalisis[] {
  if (tickets.length === 0) return [];

  let minFecha = filtros.fechaInicio;
  let maxFecha = filtros.fechaFin;

  for (const t of tickets) {
    const f = normalizarFechaTicket(t.fecha) || normalizarFechaTicket(t.createdAt);
    if (!f) continue;
    if (!minFecha || f < minFecha) minFecha = f;
    if (!maxFecha || f > maxFecha) maxFecha = f;
  }

  const buckets = generarBucketsContinuos(minFecha, maxFecha, granularidad);
  let gastoTotal = 0;

  for (const t of tickets) {
    const f = normalizarFechaTicket(t.fecha) || normalizarFechaTicket(t.createdAt);
    if (!f) continue;

    const meta = crearMetaBucket(f, granularidad);
    const importe = Number.isFinite(t.importe) ? t.importe : 0;
    gastoTotal += importe;

    const existente = buckets.get(meta.key);
    if (existente) {
      existente.total += importe;
      existente.cantidad += 1;
      if (t.estadoPago === "pagado") existente.pagado += importe;
      else existente.pendiente += importe;
    } else {
      buckets.set(meta.key, {
        ...meta,
        total: importe,
        pagado: t.estadoPago === "pagado" ? importe : 0,
        pendiente: t.estadoPago === "pendiente" ? importe : 0,
        cantidad: 1,
      });
    }
  }

  const ordenados = Array.from(buckets.entries())
    .sort(([, a], [, b]) => a.fechaInicio.localeCompare(b.fechaInicio))
    .map(([key, b]) => ({
      key,
      label: b.label,
      labelCorto: b.labelCorto,
      fechaInicio: b.fechaInicio,
      fechaFin: b.fechaFin,
      total: b.total,
      pagado: b.pagado,
      pendiente: b.pendiente,
      cantidad: b.cantidad,
      porcentaje: gastoTotal > 0 ? (b.total / gastoTotal) * 100 : 0,
      variacionBloquePrevioPct: null as number | null,
    }));

  for (let i = 1; i < ordenados.length; i += 1) {
    const previo = ordenados[i - 1];
    const actual = ordenados[i];
    if (previo && previo.total > 0) {
      actual.variacionBloquePrevioPct =
        ((actual.total - previo.total) / previo.total) * 100;
    }
  }

  return ordenados;
}

// ---------------------------------------------------------------------------
// 4. Comparación entre periodos
// ---------------------------------------------------------------------------

export function obtenerMesesConRegistros(tickets: Ticket[]): OpcionMesAnalisis[] {
  const mapa = new Map<string, { cantidad: number; total: number }>();

  for (const t of tickets) {
    const f = normalizarFechaTicket(t.fecha) || normalizarFechaTicket(t.createdAt);
    if (!f) continue;
    const key = f.slice(0, 7);
    const importe = Number.isFinite(t.importe) ? t.importe : 0;
    const existente = mapa.get(key);
    if (existente) {
      existente.cantidad += 1;
      existente.total += importe;
    } else {
      mapa.set(key, { cantidad: 1, total: importe });
    }
  }

  return Array.from(mapa.entries())
    .sort(([a], [b]) => b.localeCompare(a))
    .map(([key, info]) => ({
      key,
      label: etiquetaMesClave(key),
      cantidad: info.cantidad,
      total: info.total,
    }));
}

function construirVentana(
  ticketsBase: Ticket[],
  etiqueta: string,
  fechaInicio: string,
  fechaFin: string,
): { ventana: ResumenVentanaComparacion; tickets: Ticket[] } {
  const filtrados = ticketsBase.filter((t) => {
    const f = normalizarFechaTicket(t.fecha) || normalizarFechaTicket(t.createdAt);
    return Boolean(f && f >= fechaInicio && f <= fechaFin);
  });

  const total = filtrados.reduce(
    (acc, t) => acc + (Number.isFinite(t.importe) ? t.importe : 0),
    0,
  );
  const cantidad = filtrados.length;

  return {
    tickets: filtrados,
    ventana: {
      etiqueta,
      rangoTexto: formatearRangoFechas(fechaInicio, fechaFin),
      fechaInicio,
      fechaFin,
      total,
      cantidad,
      promedio: cantidad > 0 ? total / cantidad : 0,
    },
  };
}

function construirVariacionItem(
  id: string,
  nombre: string,
  actual: { total: number; cantidad: number },
  referencia: { total: number; cantidad: number },
): VariacionItemAnalisis {
  const diferenciaImporte = actual.total - referencia.total;
  let variacionPorcentaje: number | null = null;
  let estadoVariacion: VariacionItemAnalisis["estadoVariacion"] = "sin_cambio";

  if (referencia.total === 0 && actual.total > 0) {
    estadoVariacion = "nuevo";
  } else if (referencia.total > 0 && actual.total === 0) {
    variacionPorcentaje = -100;
    estadoVariacion = "sin_gasto_actual";
  } else if (referencia.total > 0) {
    variacionPorcentaje = (diferenciaImporte / referencia.total) * 100;
    if (diferenciaImporte > 0.005) estadoVariacion = "aumento";
    else if (diferenciaImporte < -0.005) estadoVariacion = "disminucion";
    else estadoVariacion = "sin_cambio";
  }

  return {
    id,
    nombre,
    montoActual: actual.total,
    cantidadActual: actual.cantidad,
    montoReferencia: referencia.total,
    cantidadReferencia: referencia.cantidad,
    diferenciaImporte,
    variacionPorcentaje,
    estadoVariacion,
  };
}

export function calcularComparacionPeriodos({
  ticketsSinFiltroFecha,
  proveedores,
  filtros,
  modo,
  mesActualClave,
  mesReferenciaClave,
  dimensionTipo,
}: {
  ticketsSinFiltroFecha: Ticket[];
  proveedores: Proveedor[];
  filtros: FiltrosAnalisis;
  modo: ModoComparacionAnalisis;
  mesActualClave: string;
  mesReferenciaClave: string;
  dimensionTipo: DimensionTipoGasto;
}): ComparacionPeriodosAnalisis {
  if (ticketsSinFiltroFecha.length === 0) {
    return {
      suficienteInformacion: false,
      motivoInsuficiente:
        "No existen gastos registrados con los filtros actuales para realizar comparaciones entre periodos.",
      actual: null,
      referencia: null,
      diferenciaTotal: 0,
      variacionTotalPct: null,
      diferenciaCantidad: 0,
      variacionCantidadPct: null,
      diferenciaPromedio: 0,
      variacionPromedioPct: null,
      porTipo: [],
      porProveedor: [],
    };
  }

  let rangoActual: { etiqueta: string; fechaInicio: string; fechaFin: string } | null =
    null;
  let rangoRef: { etiqueta: string; fechaInicio: string; fechaFin: string } | null =
    null;

  if (modo === "meses") {
    if (!mesActualClave || !mesReferenciaClave) {
      return {
        suficienteInformacion: false,
        motivoInsuficiente:
          "Selecciona dos meses con registros para consultar su comparación.",
        actual: null,
        referencia: null,
        diferenciaTotal: 0,
        variacionTotalPct: null,
        diferenciaCantidad: 0,
        variacionCantidadPct: null,
        diferenciaPromedio: 0,
        variacionPromedioPct: null,
        porTipo: [],
        porProveedor: [],
      };
    }

    if (mesActualClave === mesReferenciaClave) {
      return {
        suficienteInformacion: false,
        motivoInsuficiente:
          "Selecciona dos meses distintos (periodo analizado y periodo de referencia) para calcular variaciones.",
        actual: null,
        referencia: null,
        diferenciaTotal: 0,
        variacionTotalPct: null,
        diferenciaCantidad: 0,
        variacionCantidadPct: null,
        diferenciaPromedio: 0,
        variacionPromedioPct: null,
        porTipo: [],
        porProveedor: [],
      };
    }

    const rA = rangoDeClaveMes(mesActualClave);
    const rB = rangoDeClaveMes(mesReferenciaClave);
    rangoActual = { etiqueta: etiquetaMesClave(mesActualClave), ...rA };
    rangoRef = { etiqueta: etiquetaMesClave(mesReferenciaClave), ...rB };
  } else {
    // Modo automático: deriva el periodo de referencia equivalente
    if (
      filtros.fechaInicio &&
      filtros.fechaFin &&
      !esRangoFechasInvalidoAnalisis(filtros)
    ) {
      if (filtros.periodo === "mes_anterior") {
        const ini = parsearFechaLocal(filtros.fechaInicio);
        const refIni = new Date(ini.getFullYear(), ini.getMonth() - 1, 1, 12, 0, 0);
        const refFin = new Date(ini.getFullYear(), ini.getMonth(), 0, 12, 0, 0);
        const claveActual = filtros.fechaInicio.slice(0, 7);
        const claveRef = fechaAIsoLocal(refIni).slice(0, 7);

        rangoActual = {
          etiqueta: etiquetaMesClave(claveActual),
          fechaInicio: filtros.fechaInicio,
          fechaFin: filtros.fechaFin,
        };
        rangoRef = {
          etiqueta: etiquetaMesClave(claveRef),
          fechaInicio: fechaAIsoLocal(refIni),
          fechaFin: fechaAIsoLocal(refFin),
        };
      } else if (filtros.periodo === "este_mes") {
        const fin = parsearFechaLocal(filtros.fechaFin);
        const refIni = new Date(fin.getFullYear(), fin.getMonth() - 1, 1, 12, 0, 0);
        const ultimoDiaRef = new Date(fin.getFullYear(), fin.getMonth(), 0, 12, 0, 0);
        const diaEquivalente = Math.min(fin.getDate(), ultimoDiaRef.getDate());
        const refFin = new Date(
          fin.getFullYear(),
          fin.getMonth() - 1,
          diaEquivalente,
          12,
          0,
          0,
        );

        rangoActual = {
          etiqueta: `Mes actual (${formatearRangoFechas(filtros.fechaInicio, filtros.fechaFin)})`,
          fechaInicio: filtros.fechaInicio,
          fechaFin: filtros.fechaFin,
        };
        rangoRef = {
          etiqueta: `Mismo tramo mes previo (${formatearRangoFechas(fechaAIsoLocal(refIni), fechaAIsoLocal(refFin))})`,
          fechaInicio: fechaAIsoLocal(refIni),
          fechaFin: fechaAIsoLocal(refFin),
        };
      } else {
        const dias = diferenciaDiasInclusiva(filtros.fechaInicio, filtros.fechaFin);
        const refFinIso = sumarDiasIso(filtros.fechaInicio, -1);
        const refIniIso = sumarDiasIso(filtros.fechaInicio, -dias);

        rangoActual = {
          etiqueta: `Periodo seleccionado (${dias} día${dias === 1 ? "" : "s"})`,
          fechaInicio: filtros.fechaInicio,
          fechaFin: filtros.fechaFin,
        };
        rangoRef = {
          etiqueta: `Periodo anterior equivalente (${dias} día${dias === 1 ? "" : "s"})`,
          fechaInicio: refIniIso,
          fechaFin: refFinIso,
        };
      }
    } else {
      // Vista "Todo el historial" o rango abierto: compara los 2 meses más recientes con registros
      const meses = obtenerMesesConRegistros(ticketsSinFiltroFecha);
      if (meses.length < 2) {
        return {
          suficienteInformacion: false,
          motivoInsuficiente:
            meses.length === 1
              ? `Solo existen gastos registrados en ${meses[0].label}. Se requieren registros en al menos dos periodos para comparar variaciones.`
              : "No hay suficientes periodos con gastos registrados para realizar una comparación.",
          actual: null,
          referencia: null,
          diferenciaTotal: 0,
          variacionTotalPct: null,
          diferenciaCantidad: 0,
          variacionCantidadPct: null,
          diferenciaPromedio: 0,
          variacionPromedioPct: null,
          porTipo: [],
          porProveedor: [],
        };
      }

      const mAct = meses[0];
      const mRef = meses[1];
      rangoActual = {
        etiqueta: mAct.label,
        ...rangoDeClaveMes(mAct.key),
      };
      rangoRef = {
        etiqueta: mRef.label,
        ...rangoDeClaveMes(mRef.key),
      };
    }
  }

  const datosActual = construirVentana(
    ticketsSinFiltroFecha,
    rangoActual.etiqueta,
    rangoActual.fechaInicio,
    rangoActual.fechaFin,
  );
  const datosRef = construirVentana(
    ticketsSinFiltroFecha,
    rangoRef.etiqueta,
    rangoRef.fechaInicio,
    rangoRef.fechaFin,
  );

  if (datosActual.ventana.cantidad === 0 || datosRef.ventana.cantidad === 0) {
    const detalleFaltante =
      datosActual.ventana.cantidad === 0 && datosRef.ventana.cantidad === 0
        ? `Ni el periodo analizado (${datosActual.ventana.rangoTexto}) ni el periodo de referencia (${datosRef.ventana.rangoTexto}) tienen gastos registrados.`
        : datosActual.ventana.cantidad === 0
          ? `El periodo analizado (${datosActual.ventana.rangoTexto}) no tiene gastos registrados para comparar contra ${datosRef.ventana.etiqueta}.`
          : `El periodo de referencia (${datosRef.ventana.rangoTexto}) no cuenta con gastos registrados, por lo que no hay base histórica suficiente para calcular variaciones.`;

    return {
      suficienteInformacion: false,
      motivoInsuficiente: detalleFaltante,
      actual: datosActual.ventana,
      referencia: datosRef.ventana,
      diferenciaTotal: 0,
      variacionTotalPct: null,
      diferenciaCantidad: 0,
      variacionCantidadPct: null,
      diferenciaPromedio: 0,
      variacionPromedioPct: null,
      porTipo: [],
      porProveedor: [],
    };
  }

  // Variación por tipo/clasificación
  const tiposActual = calcularDistribucionTipo(datosActual.tickets, dimensionTipo);
  const tiposRef = calcularDistribucionTipo(datosRef.tickets, dimensionTipo);
  const mapaTiposRef = new Map(tiposRef.map((t) => [t.id, t]));

  const ordenTiposIds =
    dimensionTipo === "metodo_pago"
      ? ["efectivo", "transferencia"]
      : ["pagado", "pendiente"];

  const porTipo: VariacionItemAnalisis[] = ordenTiposIds
    .map((id) => {
      const a = tiposActual.find((x) => x.id === id);
      const r = mapaTiposRef.get(id);
      const label = a?.label ?? r?.label ?? id;
      return construirVariacionItem(
        id,
        label,
        { total: a?.total ?? 0, cantidad: a?.cantidad ?? 0 },
        { total: r?.total ?? 0, cantidad: r?.cantidad ?? 0 },
      );
    })
    .filter((item) => item.montoActual > 0 || item.montoReferencia > 0);

  // Variación por proveedor
  const provActual = calcularGastosPorProveedor(datosActual.tickets, proveedores);
  const provRef = calcularGastosPorProveedor(datosRef.tickets, proveedores);

  const mapaProvActual = new Map(provActual.map((p) => [p.proveedorId, p]));
  const mapaProvRef = new Map(provRef.map((p) => [p.proveedorId, p]));
  const idsProveedores = new Set([
    ...mapaProvActual.keys(),
    ...mapaProvRef.keys(),
  ]);

  const porProveedor: VariacionItemAnalisis[] = Array.from(idsProveedores)
    .map((id) => {
      const a = mapaProvActual.get(id);
      const r = mapaProvRef.get(id);
      const nombre = a?.proveedorNombre ?? r?.proveedorNombre ?? "Proveedor";
      return construirVariacionItem(
        id,
        nombre,
        { total: a?.total ?? 0, cantidad: a?.cantidad ?? 0 },
        { total: r?.total ?? 0, cantidad: r?.cantidad ?? 0 },
      );
    })
    .sort(
      (a, b) =>
        Math.max(b.montoActual, b.montoReferencia) -
          Math.max(a.montoActual, a.montoReferencia) ||
        Math.abs(b.diferenciaImporte) - Math.abs(a.diferenciaImporte),
    );

  const diferenciaTotal = datosActual.ventana.total - datosRef.ventana.total;
  const variacionTotalPct =
    datosRef.ventana.total > 0
      ? (diferenciaTotal / datosRef.ventana.total) * 100
      : null;

  const diferenciaCantidad =
    datosActual.ventana.cantidad - datosRef.ventana.cantidad;
  const variacionCantidadPct =
    datosRef.ventana.cantidad > 0
      ? (diferenciaCantidad / datosRef.ventana.cantidad) * 100
      : null;

  const diferenciaPromedio =
    datosActual.ventana.promedio - datosRef.ventana.promedio;
  const variacionPromedioPct =
    datosRef.ventana.promedio > 0
      ? (diferenciaPromedio / datosRef.ventana.promedio) * 100
      : null;

  return {
    suficienteInformacion: true,
    motivoInsuficiente: null,
    actual: datosActual.ventana,
    referencia: datosRef.ventana,
    diferenciaTotal,
    variacionTotalPct,
    diferenciaCantidad,
    variacionCantidadPct,
    diferenciaPromedio,
    variacionPromedioPct,
    porTipo,
    porProveedor,
  };
}
