import {
  calcularRangoPreset,
  fechaAIsoLocal,
} from "@/components/analisis/analisisUtils";
import { construirDatosDashboard } from "@/components/dashboard/dashboardUtils";
import { DashboardView } from "@/components/dashboard/dashboardView";
import { getAnalisisGastos } from "@/services/analisis.service";
import { getGastosRecurrentes } from "@/services/gastos-recurrentes.service";
import { getServicios } from "@/services/servicios.service";
import { getTickets } from "@/services/tickets.service";
import {
  ANALISIS_RESULTADO_VACIO,
  type AnalisisGastosResultado,
} from "@/types/analisis";
import type { GastoRecurrente } from "@/types/gastoRecurrente";
import type { Servicio } from "@/types/servicio";
import type { Ticket } from "@/types/ticket";

export default async function DashboardPage() {
  const ahora = new Date();
  const hoyIso = fechaAIsoLocal(ahora);
  const rangoEsteMes = calcularRangoPreset("este_mes", hoyIso);

  let analisisMesActual: AnalisisGastosResultado = ANALISIS_RESULTADO_VACIO;
  let analisisHistoricoMensual: AnalisisGastosResultado =
    ANALISIS_RESULTADO_VACIO;
  let tickets: Ticket[] = [];
  let servicios: Servicio[] = [];
  let gastosRecurrentes: GastoRecurrente[] = [];
  const errores: string[] = [];

  const [
    mesActualResult,
    historicoMensualResult,
    ticketsResult,
    serviciosResult,
    recurrentesResult,
  ] = await Promise.allSettled([
    getAnalisisGastos({
      periodo: "este_mes",
      fechaInicio: rangoEsteMes.fechaInicio,
      fechaFin: rangoEsteMes.fechaFin,
    }),
    getAnalisisGastos({
      periodo: "todos",
      agrupacion: "mes",
    }),
    getTickets(),
    getServicios(),
    getGastosRecurrentes(),
  ]);

  if (mesActualResult.status === "fulfilled") {
    analisisMesActual = mesActualResult.value;
  } else {
    errores.push(
      mesActualResult.reason instanceof Error
        ? mesActualResult.reason.message
        : "No se pudieron consultar los indicadores del mes.",
    );
  }

  if (historicoMensualResult.status === "fulfilled") {
    analisisHistoricoMensual = historicoMensualResult.value;
  } else if (mesActualResult.status === "fulfilled") {
    errores.push(
      historicoMensualResult.reason instanceof Error
        ? historicoMensualResult.reason.message
        : "No se pudo consultar la evolución mensual de gastos.",
    );
  }

  if (ticketsResult.status === "fulfilled") {
    tickets = ticketsResult.value;
  } else {
    errores.push(
      ticketsResult.reason instanceof Error
        ? ticketsResult.reason.message
        : "No se pudieron consultar los tickets pendientes.",
    );
  }

  if (serviciosResult.status === "fulfilled") {
    servicios = serviciosResult.value;
  } else {
    errores.push(
      serviciosResult.reason instanceof Error
        ? serviciosResult.reason.message
        : "No se pudieron consultar los servicios próximos a vencer.",
    );
  }

  if (recurrentesResult.status === "fulfilled") {
    gastosRecurrentes = recurrentesResult.value;
  } else {
    errores.push(
      recurrentesResult.reason instanceof Error
        ? recurrentesResult.reason.message
        : "No se pudieron consultar los gastos recurrentes programados.",
    );
  }

  const datos = construirDatosDashboard({
    analisisMesActual,
    analisisHistoricoMensual,
    tickets,
    servicios,
    gastosRecurrentes,
    presupuesto: null,
    fechaReferencia: ahora,
  });

  const errorInicial =
    errores.length > 0 ? Array.from(new Set(errores)).join(" ") : null;

  return <DashboardView datos={datos} errorInicial={errorInicial} />;
}
