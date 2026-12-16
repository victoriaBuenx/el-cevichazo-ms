import { HistorialGrid } from "@/components/historial/historialGrid";
import { getGastosRecurrentes } from "@/services/gastos-recurrentes.service";
import { getProveedores } from "@/services/proveedores.service";
import { getServicios } from "@/services/servicios.service";
import { getTickets } from "@/services/tickets.service";
import type { GastoRecurrente } from "@/types/gastoRecurrente";
import type { Proveedor } from "@/types/proveedor";
import type { Servicio } from "@/types/servicio";
import type { Ticket } from "@/types/ticket";

export default async function HistorialPage() {
  let tickets: Ticket[] = [];
  let servicios: Servicio[] = [];
  let gastosRecurrentes: GastoRecurrente[] = [];
  let proveedores: Proveedor[] = [];
  const errores: string[] = [];

  const [
    ticketsResult,
    serviciosResult,
    recurrentesResult,
    proveedoresResult,
  ] = await Promise.allSettled([
    getTickets(),
    getServicios(),
    getGastosRecurrentes(),
    getProveedores(),
  ]);

  if (ticketsResult.status === "fulfilled") {
    tickets = ticketsResult.value;
  } else {
    errores.push(
      ticketsResult.reason instanceof Error
        ? ticketsResult.reason.message
        : "No se pudieron consultar los tickets.",
    );
  }

  if (serviciosResult.status === "fulfilled") {
    servicios = serviciosResult.value;
  } else {
    errores.push(
      serviciosResult.reason instanceof Error
        ? serviciosResult.reason.message
        : "No se pudieron consultar los servicios.",
    );
  }

  if (recurrentesResult.status === "fulfilled") {
    gastosRecurrentes = recurrentesResult.value;
  } else {
    errores.push(
      recurrentesResult.reason instanceof Error
        ? recurrentesResult.reason.message
        : "No se pudieron consultar los gastos recurrentes.",
    );
  }

  if (proveedoresResult.status === "fulfilled") {
    proveedores = proveedoresResult.value;
  }

  const errorInicial =
    errores.length > 0 ? Array.from(new Set(errores)).join(" ") : null;

  return (
    <div className="flex flex-col gap-6 w-full max-w-full min-w-0">
      <div className="flex flex-col gap-1">
        <h1 className="text-2xl font-bold tracking-tight">
          Historial de Gastos
        </h1>
        <p className="text-sm text-muted-foreground">
          Consulta los gastos registrados en el sistema, filtra por periodo,
          proveedor o tipo de gasto y visualiza sus comprobantes asociados.
        </p>
      </div>

      <HistorialGrid
        initialTickets={tickets}
        initialServicios={servicios}
        initialGastosRecurrentes={gastosRecurrentes}
        proveedores={proveedores}
        errorInicial={errorInicial}
      />
    </div>
  );
}
