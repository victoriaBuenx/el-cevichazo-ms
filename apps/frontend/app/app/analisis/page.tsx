import { AnalisisGrid } from "@/components/analisis/analisisGrid";
import {
  esRangoFechasInvalidoAnalisis,
  fechaAIsoLocal,
  filtrosAnalisisDesdeSearchParams,
} from "@/components/analisis/analisisUtils";
import { getAnalisisGastos } from "@/services/analisis.service";
import { getProveedores } from "@/services/proveedores.service";
import {
  ANALISIS_RESULTADO_VACIO,
  type AnalisisGastosResultado,
} from "@/types/analisis";
import type { Proveedor } from "@/types/proveedor";

export default async function AnalisisPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const fechaReferencia = fechaAIsoLocal(new Date());
  const filtros = filtrosAnalisisDesdeSearchParams(
    await searchParams,
    fechaReferencia,
  );
  const rangoInvalido = esRangoFechasInvalidoAnalisis(filtros);

  let analisis: AnalisisGastosResultado = ANALISIS_RESULTADO_VACIO;
  let proveedores: Proveedor[] = [];
  let errorInicial: string | null = null;

  const [analisisResult, proveedoresResult] = await Promise.allSettled([
    rangoInvalido
      ? Promise.resolve(ANALISIS_RESULTADO_VACIO)
      : getAnalisisGastos(filtros),
    getProveedores(),
  ]);

  if (analisisResult.status === "fulfilled") {
    analisis = analisisResult.value;
  } else {
    errorInicial =
      analisisResult.reason instanceof Error
        ? analisisResult.reason.message
        : "No se pudo consultar el análisis de gastos registrados.";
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
        analisis={analisis}
        proveedores={proveedores}
        filtrosIniciales={filtros}
        fechaReferencia={fechaReferencia}
        errorInicial={errorInicial}
      />
    </div>
  );
}
