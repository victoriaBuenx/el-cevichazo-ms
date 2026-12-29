import { formatearFechaServicio } from "@/components/servicios/serviciosUtils";
import type { AnalisisGastosResultado } from "@/types/analisis";
import type {
  DatosDashboard,
  ElementoAtencionDashboard,
  ResumenPresupuestoDashboard,
} from "@/types/dashboard";
import type { GastoRecurrente } from "@/types/gastoRecurrente";
import type { Servicio } from "@/types/servicio";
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

export function formatearMonedaDashboard(cantidad: number): string {
  return new Intl.NumberFormat("es-MX", {
    style: "currency",
    currency: "MXN",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(Number.isFinite(cantidad) ? cantidad : 0);
}

export function formatearMonedaCompactaDashboard(cantidad: number): string {
  const valor = Number.isFinite(cantidad) ? cantidad : 0;
  const abs = Math.abs(valor);
  const signo = valor < 0 ? "-" : "";

  if (abs >= 1_000_000) return `${signo}$${(abs / 1_000_000).toFixed(1)}M`;
  if (abs >= 1_000) {
    const miles = abs / 1_000;
    return `${signo}$${miles >= 100 ? Math.round(miles) : miles.toFixed(1)}k`;
  }
  return `${signo}$${Math.round(abs)}`;
}

export function obtenerEtiquetaMesActual(fechaReferencia = new Date()): string {
  const mes = MESES_LARGOS[fechaReferencia.getMonth()] ?? "";
  return `${mes} ${fechaReferencia.getFullYear()}`;
}

function calcularDiasHastaFecha(
  fechaIso?: string | null,
  hoyReferencia?: Date,
): number | null {
  if (!fechaIso) return null;
  const soloFecha = fechaIso.split("T")[0];
  if (!soloFecha) return null;

  const [y, m, d] = soloFecha.split("-").map(Number);
  if (!y || !m || !d) return null;

  const destino = new Date(y, m - 1, d, 0, 0, 0, 0);
  const base = hoyReferencia ? new Date(hoyReferencia) : new Date();
  base.setHours(0, 0, 0, 0);

  return Math.round((destino.getTime() - base.getTime()) / 86_400_000);
}

function describirDiasVencimiento(dias: number): string {
  if (dias < 0) {
    const atraso = Math.abs(dias);
    return atraso === 1 ? "Vencido ayer" : `Vencido hace ${atraso} días`;
  }
  if (dias === 0) return "Vence hoy";
  if (dias === 1) return "Vence mañana";
  return `Vence en ${dias} días`;
}

/**
 * Ensambla la vista ejecutiva del Dashboard reutilizando los datos reales
 * devueltos por los servicios actuales (análisis mensual/histórico, tickets,
 * servicios y gastos recurrentes), sin simular datos inexistentes.
 */
export function construirDatosDashboard({
  analisisMesActual,
  analisisHistoricoMensual,
  tickets,
  servicios,
  gastosRecurrentes,
  presupuesto = null,
  fechaReferencia = new Date(),
}: {
  analisisMesActual: AnalisisGastosResultado;
  analisisHistoricoMensual: AnalisisGastosResultado;
  tickets: Ticket[];
  servicios: Servicio[];
  gastosRecurrentes: GastoRecurrente[];
  presupuesto?: ResumenPresupuestoDashboard | null;
  fechaReferencia?: Date;
}): DatosDashboard {
  const mesActualEtiqueta = obtenerEtiquetaMesActual(fechaReferencia);

  const ticketsPendientes = tickets
    .filter((t) => t.estadoPago === "pendiente")
    .sort((a, b) => (a.fecha || "").localeCompare(b.fecha || ""));

  const pagosPendientesCantidad =
    tickets.length > 0
      ? ticketsPendientes.length
      : analisisHistoricoMensual.indicadores.cantidadPendientes;

  const pagosPendientesMonto =
    tickets.length > 0
      ? ticketsPendientes.reduce((acc, t) => acc + (t.importe ?? 0), 0)
      : analisisHistoricoMensual.indicadores.gastoPendiente;

  const elementosAtencion: ElementoAtencionDashboard[] = [];

  // 1. Tickets pendientes de liquidación
  for (const t of ticketsPendientes) {
    elementosAtencion.push({
      id: `ticket-pendiente-${t.id}`,
      tipo: "pago_pendiente",
      nivel: "advertencia",
      titulo: t.descripcion,
      subtitulo: `${t.proveedorNombre} · Registrado el ${formatearFechaServicio(t.fecha)}`,
      etiquetaEstado: "Pago pendiente",
      monto: t.importe,
      href: "/app/gastos/tickets",
      ordenPrioridad: 20,
    });
  }

  // 2. Servicios activos vencidos o próximos a vencer
  let serviciosPorAtender = 0;
  for (const s of servicios) {
    if (!s.isActive || !s.nextDueDate) continue;
    const dias = calcularDiasHastaFecha(s.nextDueDate, fechaReferencia);
    if (dias === null) continue;

    const ventanaAlerta =
      s.reminderEnabled && s.reminderDaysBefore ? s.reminderDaysBefore : 7;

    if (dias <= ventanaAlerta) {
      serviciosPorAtender += 1;
      const esVencido = dias < 0;
      elementosAtencion.push({
        id: `servicio-venc-${s.id}`,
        tipo: "servicio_vencimiento",
        nivel: esVencido ? "critico" : "advertencia",
        titulo: s.name,
        subtitulo: `${s.supplierName ? `${s.supplierName} · ` : ""}Fecha límite: ${formatearFechaServicio(s.nextDueDate)}`,
        etiquetaEstado: describirDiasVencimiento(dias),
        monto: s.amount ?? null,
        href: "/app/gastos/servicios",
        ordenPrioridad: esVencido ? 5 : 30 + Math.max(0, dias),
      });
    }
  }

  // 3. Gastos recurrentes activos vencidos o próximos a vencer (<= 7 días)
  let recurrentesPorAtender = 0;
  for (const g of gastosRecurrentes) {
    if (!g.isActive || !g.nextDueDate) continue;
    const dias = calcularDiasHastaFecha(g.nextDueDate, fechaReferencia);
    if (dias === null) continue;

    if (dias <= 7) {
      recurrentesPorAtender += 1;
      const esVencido = dias < 0;
      elementosAtencion.push({
        id: `recurrente-venc-${g.id}`,
        tipo: "recurrente_vencimiento",
        nivel: esVencido ? "critico" : "advertencia",
        titulo: g.name,
        subtitulo: `${g.supplierName ? `${g.supplierName} · ` : ""}Próximo pago: ${formatearFechaServicio(g.nextDueDate)}`,
        etiquetaEstado: describirDiasVencimiento(dias),
        monto: g.estimatedAmount,
        href: "/app/gastos/recurrentes",
        ordenPrioridad: esVencido ? 10 : 40 + Math.max(0, dias),
      });
    }
  }

  // 4. Alertas presupuestales (solo cuando exista presupuesto real configurado y >= 85% usado)
  if (presupuesto && presupuesto.presupuestoMensual > 0) {
    if (presupuesto.porcentajeUtilizado >= 100) {
      elementosAtencion.push({
        id: "presupuesto-excedido",
        tipo: "presupuesto",
        nivel: "critico",
        titulo: "Presupuesto mensual superado",
        subtitulo: `Se ha utilizado el ${presupuesto.porcentajeUtilizado.toFixed(1)}% del presupuesto de ${mesActualEtiqueta}`,
        etiquetaEstado: "Excedido",
        monto: Math.abs(presupuesto.montoDisponible),
        href: "/app/analisis",
        ordenPrioridad: 1,
      });
    } else if (presupuesto.porcentajeUtilizado >= 85) {
      elementosAtencion.push({
        id: "presupuesto-alerta",
        tipo: "presupuesto",
        nivel: "advertencia",
        titulo: "Presupuesto mensual próximo al límite",
        subtitulo: `Restan ${formatearMonedaDashboard(presupuesto.montoDisponible)} disponibles en ${mesActualEtiqueta}`,
        etiquetaEstado: `${presupuesto.porcentajeUtilizado.toFixed(0)}% usado`,
        monto: presupuesto.montoDisponible,
        href: "/app/analisis",
        ordenPrioridad: 15,
      });
    }
  }

  elementosAtencion.sort((a, b) => a.ordenPrioridad - b.ordenPrioridad);

  const compMes = analisisMesActual.comparacionAutomatica;
  const variacionMesAnteriorPct =
    compMes.suficienteInformacion && compMes.variacionTotalPct !== null
      ? compMes.variacionTotalPct
      : null;

  const evolucionMensual = analisisHistoricoMensual.porPeriodo.slice(-6);

  return {
    tieneDatosEnSistema:
      analisisHistoricoMensual.tieneGastosRegistradosEnSistema ||
      tickets.length > 0,
    indicadores: {
      mesActualEtiqueta,
      gastoMesActual: analisisMesActual.indicadores.gastoTotal,
      gastoPagadoMes: analisisMesActual.indicadores.gastoPagado,
      variacionMesAnteriorPct,
      etiquetaReferenciaMes: compMes.referencia?.etiqueta ?? null,
      gastosRegistradosMes: analisisMesActual.indicadores.cantidadGastos,
      proveedoresActivosMes:
        analisisMesActual.indicadores.totalProveedoresActivosEnPeriodo,
      pagosPendientesCantidad,
      pagosPendientesMonto,
      presupuesto,
    },
    evolucionMensual,
    distribucionProveedoresMes: analisisMesActual.porProveedor,
    distribucionMetodoMes: analisisMesActual.porMetodoPago,
    elementosAtencion,
    resumenAtencion: {
      pagosPendientes: pagosPendientesCantidad,
      serviciosPorAtender,
      recurrentesPorAtender,
    },
  };
}
