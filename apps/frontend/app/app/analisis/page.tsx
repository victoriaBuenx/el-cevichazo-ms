import { AnalisisGrid } from "@/components/analisis/analisisGrid";
import {
  fechaAIsoLocal,
  filtrosAnalisisDesdeSearchParams,
} from "@/components/analisis/analisisUtils";
import { getProveedores } from "@/services/proveedores.service";
import { getTickets } from "@/services/tickets.service";
import type { Proveedor } from "@/types/proveedor";
import type { Ticket } from "@/types/ticket";

export default async function AnalisisPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const fechaReferencia = fechaAIsoLocal(new Date());
  const filtrosIniciales = filtrosAnalisisDesdeSearchParams(
    await searchParams,
    fechaReferencia,
  );

  let tickets: Ticket[] = [];
  let proveedores: Proveedor[] = [];
  let errorInicial: string | null = null;

  const [ticketsResult, proveedoresResult] = await Promise.allSettled([
    getTickets(),
    getProveedores(),
  ]);

  if (ticketsResult.status === "fulfilled") {
    tickets = ticketsResult.value;
  } else {
    errorInicial =
      ticketsResult.reason instanceof Error
        ? ticketsResult.reason.message
        : "No se pudieron consultar los gastos registrados para su análisis.";
  }

  if (proveedoresResult.status === "fulfilled") {
    proveedores = proveedoresResult.value;
  }

  return (
    <div className="flex flex-col gap-6 w-full max-w-full min-w-0">
      <div className="flex flex-col gap-1">
        <h1 className="text-2xl font-bold tracking-tight">
          Análisis de Gastos
        </h1>
        <p className="text-sm text-muted-foreground">
          Explora el comportamiento histórico de los gastos operativos
          registrados, su distribución por tipo y proveedor, y las variaciones
          entre periodos para apoyar decisiones administrativas.
        </p>
      </div>

      <AnalisisGrid
        initialTickets={tickets}
        proveedores={proveedores}
        filtrosIniciales={filtrosIniciales}
        fechaReferencia={fechaReferencia}
        errorInicial={errorInicial}
      />
    </div>
  );
}
