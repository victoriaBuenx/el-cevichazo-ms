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
  FILTROS_ANALISIS_VACIOS,
  type AgrupacionPeriodoAnalisis,
  type DimensionTipoGasto,
  type FiltroEstadoAnalisis,
  type FiltroMetodoAnalisis,
  type FiltrosAnalisis,
  type ModoComparacionAnalisis,
  type PeriodoPresetAnalisis,
} from "@/types/analisis";
import type { Proveedor } from "@/types/proveedor";
import type { Ticket } from "@/types/ticket";
import {
  agruparTicketsPorPeriodo,
  calcularComparacionPeriodos,
  calcularDistribucionTipo,
  calcularGastosPorProveedor,
  calcularIndicadoresAnalisis,
  calcularRangoPreset,
  esRangoFechasInvalidoAnalisis,
  filtrarTicketsAnalisis,
  filtrarTicketsSinFecha,
  filtrosAnalisisAQueryString,
  hayFiltrosAnalisisActivos,
  obtenerMesesConRegistros,
  resolverGranularidadEfectiva,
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
  initialTickets?: Ticket[];
  proveedores?: Proveedor[];
  filtrosIniciales?: FiltrosAnalisis;
  fechaReferencia: string;
  errorInicial?: string | null;
}

export function AnalisisGrid({
  initialTickets = [],
  proveedores = [],
  filtrosIniciales = FILTROS_ANALISIS_VACIOS,
  fechaReferencia,
  errorInicial = null,
}: AnalisisGridProps) {
  const router = useRouter();
  const pathname = usePathname();
  const [actualizando, startTransition] = useTransition();

  const [filtros, setFiltros] = useState<FiltrosAnalisis>(filtrosIniciales);
  const [dimensionTipo, setDimensionTipo] =
    useState<DimensionTipoGasto>("metodo_pago");
  const [modoComparacion, setModoComparacion] =
    useState<ModoComparacionAnalisis>("automatico");

  const [errorMensaje, setErrorMensaje] = useState<string | null>(errorInicial);
  const [prevErrorInicial, setPrevErrorInicial] = useState<string | null>(
    errorInicial,
  );

  if (errorInicial !== prevErrorInicial) {
    setPrevErrorInicial(errorInicial);
    setErrorMensaje(errorInicial);
  }

  // Sincroniza los filtros activos con la URL sin recargar la página
  useEffect(() => {
    if (typeof window === "undefined") return;
    if (esRangoFechasInvalidoAnalisis(filtros)) return;

    const qs = filtrosAnalisisAQueryString(filtros);
    const destino = qs ? `${pathname}?${qs}` : pathname;
    const actual = `${window.location.pathname}${window.location.search}`;
    if (actual !== destino) {
      window.history.replaceState(null, "", destino);
    }
  }, [filtros, pathname]);

  const proveedoresOpciones = useMemo<OpcionProveedorAnalisis[]>(() => {
    const mapa = new Map<string, string>();
    for (const p of proveedores) {
      mapa.set(p.id, p.name);
    }
    for (const t of initialTickets) {
      if (t.proveedorId && t.proveedorNombre && !mapa.has(t.proveedorId)) {
        mapa.set(t.proveedorId, t.proveedorNombre);
      }
    }
    return Array.from(mapa.entries())
      .map(([id, name]) => ({ id, name }))
      .sort((a, b) => a.name.localeCompare(b.name, "es"));
  }, [proveedores, initialTickets]);

  const rangoFechasInvalido = esRangoFechasInvalidoAnalisis(filtros);
  const filtrosActivos = hayFiltrosAnalisisActivos(filtros);

  const ticketsSinFecha = useMemo(
    () =>
      filtrarTicketsSinFecha(
        initialTickets,
        filtros.proveedorId,
        filtros.metodoPago,
        filtros.estadoPago,
      ),
    [initialTickets, filtros.proveedorId, filtros.metodoPago, filtros.estadoPago],
  );

  const ticketsFiltrados = useMemo(
    () => filtrarTicketsAnalisis(initialTickets, filtros),
    [initialTickets, filtros],
  );

  const mesesDisponibles = useMemo(
    () => obtenerMesesConRegistros(ticketsSinFecha),
    [ticketsSinFecha],
  );

  const [mesActualSeleccionado, setMesActualSeleccionado] = useState<string>(
    () => mesesDisponibles[0]?.key ?? "",
  );
  const [mesReferenciaSeleccionado, setMesReferenciaSeleccionado] =
    useState<string>(() => mesesDisponibles[1]?.key ?? "");

  const mesActualEfectivo = mesesDisponibles.some(
    (m) => m.key === mesActualSeleccionado,
  )
    ? mesActualSeleccionado
    : (mesesDisponibles[0]?.key ?? "");

  const mesReferenciaEfectivo =
    mesesDisponibles.some((m) => m.key === mesReferenciaSeleccionado) &&
    mesReferenciaSeleccionado !== mesActualEfectivo
      ? mesReferenciaSeleccionado
      : (mesesDisponibles.find((m) => m.key !== mesActualEfectivo)?.key ?? "");

  const indicadores = useMemo(
    () => calcularIndicadoresAnalisis(ticketsFiltrados, proveedores),
    [ticketsFiltrados, proveedores],
  );

  const granularidadEfectiva = useMemo(
    () =>
      resolverGranularidadEfectiva(
        filtros.agrupacion,
        filtros,
        ticketsFiltrados,
      ),
    [filtros, ticketsFiltrados],
  );

  const puntosPeriodo = useMemo(
    () =>
      agruparTicketsPorPeriodo(ticketsFiltrados, granularidadEfectiva, filtros),
    [ticketsFiltrados, granularidadEfectiva, filtros],
  );

  const segmentosTipo = useMemo(
    () => calcularDistribucionTipo(ticketsFiltrados, dimensionTipo),
    [ticketsFiltrados, dimensionTipo],
  );

  const gastosPorProveedor = useMemo(
    () => calcularGastosPorProveedor(ticketsFiltrados, proveedores),
    [ticketsFiltrados, proveedores],
  );

  const comparacionAutomatica = useMemo(
    () =>
      calcularComparacionPeriodos({
        ticketsSinFiltroFecha: ticketsSinFecha,
        proveedores,
        filtros,
        modo: "automatico",
        mesActualClave: mesActualEfectivo,
        mesReferenciaClave: mesReferenciaEfectivo,
        dimensionTipo,
      }),
    [
      ticketsSinFecha,
      proveedores,
      filtros,
      mesActualEfectivo,
      mesReferenciaEfectivo,
      dimensionTipo,
    ],
  );

  const comparacionActiva = useMemo(
    () =>
      modoComparacion === "automatico"
        ? comparacionAutomatica
        : calcularComparacionPeriodos({
            ticketsSinFiltroFecha: ticketsSinFecha,
            proveedores,
            filtros,
            modo: "meses",
            mesActualClave: mesActualEfectivo,
            mesReferenciaClave: mesReferenciaEfectivo,
            dimensionTipo,
          }),
    [
      modoComparacion,
      comparacionAutomatica,
      ticketsSinFecha,
      proveedores,
      filtros,
      mesActualEfectivo,
      mesReferenciaEfectivo,
      dimensionTipo,
    ],
  );

  // Controladores de filtros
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
      const nuevoFin = prev.fechaFin;
      const sinFechas = !fecha && !nuevoFin;
      return {
        ...prev,
        periodo: sinFechas ? "todos" : "personalizado",
        fechaInicio: fecha,
      };
    });
  };

  const handleFechaFinChange = (fecha: string) => {
    setFiltros((prev) => {
      const nuevoInicio = prev.fechaInicio;
      const sinFechas = !nuevoInicio && !fecha;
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

  const handleRestablecerFiltros = () => {
    setFiltros(FILTROS_ANALISIS_VACIOS);
  };

  const handleActualizar = () => {
    setErrorMensaje(null);
    startTransition(() => {
      router.refresh();
    });
  };

  const sinDatosEnSistema = initialTickets.length === 0 && !errorMensaje;
  const sinResultadosConFiltro =
    initialTickets.length > 0 &&
    ticketsFiltrados.length === 0 &&
    !rangoFechasInvalido;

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
            indicadores={indicadores}
            filtros={filtros}
            comparacionAutomatica={comparacionAutomatica}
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
                puntos={puntosPeriodo}
                agrupacionSeleccionada={filtros.agrupacion}
                granularidadEfectiva={granularidadEfectiva}
                onAgrupacionChange={handleAgrupacionChange}
              />

              <div className="grid grid-cols-1 gap-6 xl:grid-cols-2 w-full max-w-full min-w-0">
                <AnalisisTipoChart
                  segmentos={segmentosTipo}
                  dimension={dimensionTipo}
                  onDimensionChange={setDimensionTipo}
                  gastoTotal={indicadores.gastoTotal}
                  cantidadTotal={indicadores.cantidadGastos}
                />

                <AnalisisProveedoresChart
                  proveedores={gastosPorProveedor}
                  proveedorFiltradoId={filtros.proveedorId}
                  onSeleccionarProveedor={handleProveedorChange}
                />
              </div>

              <AnalisisComparacion
                comparacion={comparacionActiva}
                modo={modoComparacion}
                onModoChange={setModoComparacion}
                mesesDisponibles={mesesDisponibles}
                mesActualClave={mesActualEfectivo}
                mesReferenciaClave={mesReferenciaEfectivo}
                onMesActualChange={setMesActualSeleccionado}
                onMesReferenciaChange={setMesReferenciaSeleccionado}
                dimensionTipo={dimensionTipo}
              />
            </>
          )}
        </div>
      </div>
    </TooltipProvider>
  );
}
