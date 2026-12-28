import { HistorialGrid } from "@/components/historial/historialGrid";
import {
  esRangoFechasInvalido,
  filtrosDesdeSearchParams,
  hayFiltrosActivos,
} from "@/components/historial/historialUtils";
import { getHistorial } from "@/services/historial.service";
import { getProveedores } from "@/services/proveedores.service";
import type { RegistroHistorial } from "@/types/historial";
import type { Proveedor } from "@/types/proveedor";

export default async function HistorialPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const filtros = filtrosDesdeSearchParams(await searchParams);
  const filtrosActivos = hayFiltrosActivos(filtros);
  const rangoInvalido = esRangoFechasInvalido(filtros);

  let registros: RegistroHistorial[] = [];
  let totalGeneral = 0;
  let proveedores: Proveedor[] = [];
  const errores: string[] = [];

  const [registrosResult, totalResult, proveedoresResult] =
    await Promise.allSettled([
      // Con un rango inválido no se consulta: el grid muestra el aviso.
      rangoInvalido ? Promise.resolve([]) : getHistorial(filtros),
      // Solo se necesita una segunda consulta para el total cuando hay filtros.
      filtrosActivos ? getHistorial() : Promise.resolve(null),
      getProveedores(),
    ]);

  if (registrosResult.status === "fulfilled") {
    registros = registrosResult.value;
  } else {
    errores.push(
      registrosResult.reason instanceof Error
        ? registrosResult.reason.message
        : "No se pudo consultar el historial de gastos.",
    );
  }

  if (totalResult.status === "fulfilled") {
    totalGeneral = totalResult.value?.length ?? registros.length;
  } else {
    totalGeneral = registros.length;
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
        registros={registros}
        totalGeneral={totalGeneral}
        filtrosIniciales={filtros}
        proveedores={proveedores}
        errorInicial={errorInicial}
      />
    </div>
  );
}
