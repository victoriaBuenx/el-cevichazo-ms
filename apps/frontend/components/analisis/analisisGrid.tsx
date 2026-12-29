"use client";

import { useEffect, useMemo, useState, useTransition } from "react";
import { usePathname, useRouter } from "next/navigation";
import {
  WarningCircleIcon,
  XIcon,
  ChartBarIcon,
} from "@phosphor-icons/react";
import {
  Alert,
  AlertAction,
  AlertDescription,
  AlertTitle,
} from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { TooltipProvider } from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";
import {
  ANALISIS_RESULTADO_VACIO,
  FILTROS_ANALISIS_VACIOS,
  type AgrupacionPeriodoAnalisis,
  type AnalisisGastosResultado,
  type DimensionTipoGasto,
  type FiltroEstadoAnalisis,
  type FiltroMetodoAnalisis,
  type FiltrosAnalisis,
  type ModoComparacionAnalisis,
  type PeriodoPresetAnalisis,
} from "@/types/analisis";
import type { Proveedor } from "@/types/proveedor";
import {
  calcularRangoPreset,
  esRangoFechasInvalidoAnalisis,
  filtrosAnalisisAQueryString,
  hayFiltrosAnalisisActivos,
} from "./analisisUtils";
import {
  AnalisisFiltros,
  type OpcionProveedorAnalisis,
} from "./analisisFiltros";
import { AnalisisMetrics } from "./analisisMetrics";
import { AnalisisPeriodoChart } from "./analisisPeriodoChart";
import { AnalisisTipoChart } from "./analisisTipoChart";
import { AnalisisProveedoresChart } from "./analisisProveedoresChart";
import { AnalisisComparacion } from "./analisisComparacion";

interface AnalisisGridProps {
  /** Indicadores, series y comparaciones ya filtrados y calculados por el backend. */
  analisis?: AnalisisGastosResultado;
  proveedores?: Proveedor[];
  filtrosIniciales?: FiltrosAnalisis;
  fechaReferencia: string;
  errorInicial?: string | null;
}

export function AnalisisGrid({
  analisis = ANALISIS_RESULTADO_VACIO,
  proveedores = [],
  filtrosIniciales = FILTROS_ANALISIS_VACIOS,
  fechaReferencia,
  errorInicial = null,
}: AnalisisGridProps) {
  const router = useRouter();
  const pathname = usePathname();
  const [actualizando, startTransition] = useTransition();

  const qsUrl = filtrosAnalisisAQueryString(filtrosIniciales);

  const [filtros, setFiltros] = useState<FiltrosAnalisis>(filtrosIniciales);
  const [prevQsUrl, setPrevQsUrl] = useState(qsUrl);
  const [ultimoQsEnviado, setUltimoQsEnviado] = useState(qsUrl);

  // Sincroniza estado si la URL cambia por navegación externa (atrás/adelante)
  if (qsUrl !== prevQsUrl) {
    setPrevQsUrl(qsUrl);
    if (qsUrl !== ultimoQsEnviado) {
      setFiltros(filtrosIniciales);
      setUltimoQsEnviado(qsUrl);
    }
  }

  const [dimensionTipo, setDimensionTipo] =
    useState<DimensionTipoGasto>("metodo_pago");

  const [errorMensaje, setErrorMensaje] = useState<string | null>(errorInicial);
  const [prevErrorInicial, setPrevErrorInicial] = useState<string | null>(
    errorInicial,
  );

  if (errorInicial !== prevErrorInicial) {
    setPrevErrorInicial(errorInicial);
    setErrorMensaje(errorInicial);
  }

  const rangoFechasInvalido = esRangoFechasInvalidoAnalisis(filtros);
  const filtrosActivos = hayFiltrosAnalisisActivos(filtros);

  // Navega actualizando searchParams para que el Server Component consulte al backend
  useEffect(() => {
    if (rangoFechasInvalido) return;

    const qs = filtrosAnalisisAQueryString(filtros);
    if (qs === qsUrl) return;

    const timeout = setTimeout(() => {
      setUltimoQsEnviado(qs);
      startTransition(() => {
        router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
      });
    }, 0);

    return () => clearTimeout(timeout);
  }, [filtros, qsUrl, rangoFechasInvalido, pathname, router]);

  const proveedoresOpciones = useMemo<OpcionProveedorAnalisis[]>(() => {
    const mapa = new Map<string, string>();
    for (const p of proveedores) {
      mapa.set(p.id, p.name);
    }
    for (const s of analisis.porProveedor) {
      if (s.proveedorId && s.proveedorNombre && !mapa.has(s.proveedorId)) {
        mapa.set(s.proveedorId, s.proveedorNombre);
      }
    }
    return Array.from(mapa.entries())
      .map(([id, name]) => ({ id, name }))
      .sort((a, b) => a.name.localeCompare(b.name, "es"));
  }, [proveedores, analisis.porProveedor]);

  const mesesDisponibles = analisis.mesesDisponibles;

  const mesActualEfectivo =
    filtros.mesActualComparacion &&
    mesesDisponibles.some((m) => m.key === filtros.mesActualComparacion)
      ? filtros.mesActualComparacion
      : (mesesDisponibles[0]?.key ?? "");

  const mesReferenciaEfectivo =
    filtros.mesReferenciaComparacion &&
    mesesDisponibles.some((m) => m.key === filtros.mesReferenciaComparacion) &&
    filtros.mesReferenciaComparacion !== mesActualEfectivo
      ? filtros.mesReferenciaComparacion
      : (mesesDisponibles.find((m) => m.key !== mesActualEfectivo)?.key ?? "");

  const datosMostrados = rangoFechasInvalido
    ? ANALISIS_RESULTADO_VACIO
    : analisis;

  const segmentosTipo =
    dimensionTipo === "metodo_pago"
      ? datosMostrados.porMetodoPago
      : datosMostrados.porEstadoPago;

  // Controladores que actualizan los filtros enviados al backend
  const handlePresetChange = (preset: PeriodoPresetAnalisis) => {
    if (preset === "todos") {
      setFiltros((prev) => ({
        ...prev,
        periodo: "todos",
        fechaInicio: "",
        fechaFin: "",
      }));
      return;
    }

    const rango = calcularRangoPreset(preset, fechaReferencia);
    setFiltros((prev) => ({
      ...prev,
      periodo: preset,
      fechaInicio: rango.fechaInicio,
      fechaFin: rango.fechaFin,
    }));
  };

  const handleFechaInicioChange = (fecha: string) => {
    setFiltros((prev) => {
      const sinFechas = !fecha && !prev.fechaFin;
      return {
        ...prev,
        periodo: sinFechas ? "todos" : "personalizado",
        fechaInicio: fecha,
      };
    });
  };

  const handleFechaFinChange = (fecha: string) => {
    setFiltros((prev) => {
      const sinFechas = !prev.fechaInicio && !fecha;
      return {
        ...prev,
        periodo: sinFechas ? "todos" : "personalizado",
        fechaFin: fecha,
      };
    });
  };

  const handleProveedorChange = (proveedorId: string) => {
    setFiltros((prev) => ({ ...prev, proveedorId }));
  };

  const handleMetodoPagoChange = (metodoPago: FiltroMetodoAnalisis) => {
    setFiltros((prev) => ({ ...prev, metodoPago }));
  };

  const handleEstadoPagoChange = (estadoPago: FiltroEstadoAnalisis) => {
    setFiltros((prev) => ({ ...prev, estadoPago }));
  };

  const handleAgrupacionChange = (agrupacion: AgrupacionPeriodoAnalisis) => {
    setFiltros((prev) => ({ ...prev, agrupacion }));
  };

  const handleModoComparacionChange = (modo: ModoComparacionAnalisis) => {
    setFiltros((prev) => ({
      ...prev,
      modoComparacion: modo,
      mesActualComparacion:
        modo === "meses" ? mesActualEfectivo : prev.mesActualComparacion,
      mesReferenciaComparacion:
        modo === "meses"
          ? mesReferenciaEfectivo
          : prev.mesReferenciaComparacion,
    }));
  };

  const handleMesActualChange = (clave: string) => {
    setFiltros((prev) => {
      const nuevaRef =
        mesReferenciaEfectivo === clave
          ? (mesesDisponibles.find((m) => m.key !== clave)?.key ?? "")
          : mesReferenciaEfectivo;
      return {
        ...prev,
        modoComparacion: "meses",
        mesActualComparacion: clave,
        mesReferenciaComparacion: nuevaRef,
      };
    });
  };

  const handleMesReferenciaChange = (clave: string) => {
    setFiltros((prev) => ({
      ...prev,
      modoComparacion: "meses",
      mesActualComparacion: mesActualEfectivo,
      mesReferenciaComparacion: clave,
    }));
  };

  const handleRestablecerFiltros = () => {
    setFiltros(FILTROS_ANALISIS_VACIOS);
  };

  const handleActualizar = () => {
    setErrorMensaje(null);
    startTransition(() => {
      router.refresh();
    });
  };

  const sinDatosEnSistema =
    !analisis.tieneGastosRegistradosEnSistema && !errorMensaje;
  const sinResultadosConFiltro =
    analisis.tieneGastosRegistradosEnSistema &&
    datosMostrados.indicadores.cantidadGastos === 0 &&
    !rangoFechasInvalido &&
    !errorMensaje;

  return (
    <TooltipProvider delay={120}>
      <div className="flex flex-col gap-6 w-full max-w-full min-w-0">
        {errorMensaje && (
          <Alert
            variant="destructive"
            className="border-destructive/40 bg-destructive/5"
          >
            <WarningCircleIcon className="size-4" weight="fill" />
            <AlertTitle>Error al cargar la información de análisis</AlertTitle>
            <AlertDescription>{errorMensaje}</AlertDescription>
            <AlertAction>
              <div className="flex items-center gap-1">
                <Button
                  type="button"
                  variant="outline"
                  size="xs"
                  onClick={handleActualizar}
                  disabled={actualizando}
                >
                  Reintentar
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-xs"
                  onClick={() => setErrorMensaje(null)}
                  aria-label="Cerrar mensaje de error"
                >
                  <XIcon className="size-3.5" />
                </Button>
              </div>
            </AlertAction>
          </Alert>
        )}

        <AnalisisFiltros
          filtros={filtros}
          proveedoresOpciones={proveedoresOpciones}
          rangoFechasInvalido={rangoFechasInvalido}
          filtrosActivos={filtrosActivos}
          actualizando={actualizando}
          onPresetChange={handlePresetChange}
          onFechaInicioChange={handleFechaInicioChange}
          onFechaFinChange={handleFechaFinChange}
          onProveedorChange={handleProveedorChange}
          onMetodoPagoChange={handleMetodoPagoChange}
          onEstadoPagoChange={handleEstadoPagoChange}
          onRestablecerFiltros={handleRestablecerFiltros}
          onActualizar={handleActualizar}
        />

        <div
          aria-busy={actualizando}
          className={cn(
            "flex flex-col gap-6 transition-opacity w-full max-w-full min-w-0",
            actualizando && "opacity-60",
          )}
        >
          <AnalisisMetrics
            indicadores={datosMostrados.indicadores}
            filtros={filtros}
            comparacionAutomatica={datosMostrados.comparacionAutomatica}
          />

          {sinDatosEnSistema ? (
            <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-border/80 bg-card/50 p-12 text-center">
              <div className="flex size-14 items-center justify-center rounded-full bg-primary/10 text-primary ring-1 ring-primary/20">
                <ChartBarIcon className="size-7" weight="duotone" />
              </div>
              <h3 className="mt-4 text-base font-semibold text-foreground">
                Aún no existen gastos registrados para analizar
              </h3>
              <p className="mt-1.5 max-w-md text-sm text-muted-foreground">
                Cuando se registren tickets de gastos operativos en el sistema,
                aquí podrás explorar su evolución por periodo, distribución por
                tipo y comparativas por proveedor.
              </p>
            </div>
          ) : sinResultadosConFiltro ? (
            <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-border/80 bg-card/50 p-12 text-center">
              <div className="flex size-14 items-center justify-center rounded-full bg-primary/10 text-primary ring-1 ring-primary/20">
                <ChartBarIcon className="size-7" weight="duotone" />
              </div>
              <h3 className="mt-4 text-base font-semibold text-foreground">
                No hay gastos registrados para los criterios seleccionados
              </h3>
              <p className="mt-1.5 max-w-md text-sm text-muted-foreground">
                No se encontraron tickets dentro del periodo o combinación de
                filtros actual. Ajusta el rango de fechas o restablece los
                filtros para visualizar el comportamiento general.
              </p>
              {filtrosActivos && (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={handleRestablecerFiltros}
                  className="mt-4"
                >
                  Restablecer filtros
                </Button>
              )}
            </div>
          ) : (
            <>
              <AnalisisPeriodoChart
                puntos={datosMostrados.porPeriodo}
                agrupacionSeleccionada={filtros.agrupacion}
                granularidadEfectiva={datosMostrados.granularidadEfectiva}
                onAgrupacionChange={handleAgrupacionChange}
              />

              <div className="grid grid-cols-1 gap-6 xl:grid-cols-2 w-full max-w-full min-w-0">
                <AnalisisTipoChart
                  segmentos={segmentosTipo}
                  dimension={dimensionTipo}
                  onDimensionChange={setDimensionTipo}
                  gastoTotal={datosMostrados.indicadores.gastoTotal}
                  cantidadTotal={datosMostrados.indicadores.cantidadGastos}
                />

                <AnalisisProveedoresChart
                  proveedores={datosMostrados.porProveedor}
                  proveedorFiltradoId={filtros.proveedorId}
                  onSeleccionarProveedor={handleProveedorChange}
                />
              </div>

              <AnalisisComparacion
                comparacion={datosMostrados.comparacionActiva}
                modo={filtros.modoComparacion}
                onModoChange={handleModoComparacionChange}
                mesesDisponibles={mesesDisponibles}
                mesActualClave={mesActualEfectivo}
                mesReferenciaClave={mesReferenciaEfectivo}
                onMesActualChange={handleMesActualChange}
                onMesReferenciaChange={handleMesReferenciaChange}
                dimensionTipo={dimensionTipo}
              />
            </>
          )}
        </div>
      </div>
    </TooltipProvider>
  );
}
