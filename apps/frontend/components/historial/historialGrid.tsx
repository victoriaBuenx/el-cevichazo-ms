"use client";

import { useEffect, useMemo, useState, useTransition } from "react";
import { usePathname, useRouter } from "next/navigation";
import { WarningCircleIcon, XIcon } from "@phosphor-icons/react";
import {
  Alert,
  AlertAction,
  AlertDescription,
  AlertTitle,
} from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import {
  FILTROS_HISTORIAL_VACIOS,
  type FiltrosHistorial,
  type RegistroHistorial,
} from "@/types/historial";
import type { Proveedor } from "@/types/proveedor";
import {
  esRangoFechasInvalido,
  filtrosAQueryString,
  hayFiltrosActivos,
} from "./historialUtils";
import { HistorialMetrics } from "./historialMetrics";
import { HistorialFiltros, type OpcionProveedor } from "./historialFiltros";
import { HistorialTable } from "./historialTable";
import { HistorialDetalleDialog } from "./historialDetalleDialog";

const RETRASO_BUSQUEDA_MS = 400;

interface HistorialGridProps {
  /** Registros ya filtrados por el backend según los filtros de la URL. */
  registros?: RegistroHistorial[];
  /** Total de registros sin filtros, para las métricas. */
  totalGeneral?: number;
  filtrosIniciales?: FiltrosHistorial;
  proveedores?: Proveedor[];
  errorInicial?: string | null;
}

export function HistorialGrid({
  registros = [],
  totalGeneral = 0,
  filtrosIniciales = FILTROS_HISTORIAL_VACIOS,
  proveedores = [],
  errorInicial = null,
}: HistorialGridProps) {
  const router = useRouter();
  const pathname = usePathname();
  const [actualizando, startTransition] = useTransition();

  const qsUrl = filtrosAQueryString(filtrosIniciales);

  const [filtros, setFiltros] = useState<FiltrosHistorial>(filtrosIniciales);
  const [prevQsUrl, setPrevQsUrl] = useState(qsUrl);
  const [ultimoQsEnviado, setUltimoQsEnviado] = useState(qsUrl);

  // Si la URL cambia por fuera (atrás/adelante, enlace), se sincronizan los
  // filtros locales. Si el cambio lo provocamos nosotros, se conservan para no
  // perder lo que el usuario siga escribiendo.
  if (qsUrl !== prevQsUrl) {
    setPrevQsUrl(qsUrl);
    if (qsUrl !== ultimoQsEnviado) {
      setFiltros(filtrosIniciales);
      setUltimoQsEnviado(qsUrl);
    }
  }

  const [registroDetalle, setRegistroDetalle] =
    useState<RegistroHistorial | null>(null);
  const [detalleAbierto, setDetalleAbierto] = useState(false);

  const [errorMensaje, setErrorMensaje] = useState<string | null>(errorInicial);
  const [prevErrorInicial, setPrevErrorInicial] = useState<string | null>(
    errorInicial,
  );

  if (errorInicial !== prevErrorInicial) {
    setPrevErrorInicial(errorInicial);
    setErrorMensaje(errorInicial);
  }

  const rangoFechasInvalido = esRangoFechasInvalido(filtros);
  const filtrosActivos = hayFiltrosActivos(filtros);
  const busquedaUrl = filtrosIniciales.busqueda.trim();

  // Envía los filtros a la URL; la página (Server Component) vuelve a consultar
  // el backend con ellos. La búsqueda de texto se aplica con un pequeño retraso.
  useEffect(() => {
    if (rangoFechasInvalido) return;

    const qs = filtrosAQueryString(filtros);
    if (qs === qsUrl) return;

    const retraso =
      filtros.busqueda.trim() !== busquedaUrl ? RETRASO_BUSQUEDA_MS : 0;

    const timeout = setTimeout(() => {
      setUltimoQsEnviado(qs);
      startTransition(() => {
        router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
      });
    }, retraso);

    return () => clearTimeout(timeout);
  }, [filtros, qsUrl, busquedaUrl, rangoFechasInvalido, pathname, router]);

  const actualizarFiltro = <K extends keyof FiltrosHistorial>(
    clave: K,
    valor: FiltrosHistorial[K],
  ) => {
    setFiltros((prev) => ({ ...prev, [clave]: valor }));
  };

  const proveedoresOpciones = useMemo<OpcionProveedor[]>(() => {
    const mapa = new Map<string, string>();
    for (const p of proveedores) {
      mapa.set(p.id, p.name);
    }
    for (const r of registros) {
      if (r.proveedorId && r.proveedorNombre && !mapa.has(r.proveedorId)) {
        mapa.set(r.proveedorId, r.proveedorNombre);
      }
    }
    return Array.from(mapa.entries())
      .map(([id, name]) => ({ id, name }))
      .sort((a, b) => a.name.localeCompare(b.name, "es"));
  }, [proveedores, registros]);

  const handleLimpiarFiltros = () => {
    setFiltros(FILTROS_HISTORIAL_VACIOS);
  };

  const handleActualizar = () => {
    setErrorMensaje(null);
    startTransition(() => {
      router.refresh();
    });
  };

  const registrosMostrados = rangoFechasInvalido ? [] : registros;

  const handleVerDetalle = (registro: RegistroHistorial) => {
    setRegistroDetalle(registro);
    setDetalleAbierto(true);
  };

  return (
    <div className="flex flex-col gap-6 w-full max-w-full min-w-0">
      {errorMensaje && (
        <Alert
          variant="destructive"
          className="border-destructive/40 bg-destructive/5"
        >
          <WarningCircleIcon className="size-4" weight="fill" />
          <AlertTitle>Error al consultar el historial</AlertTitle>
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
                aria-label="Cerrar mensaje"
              >
                <XIcon className="size-3.5" />
              </Button>
            </div>
          </AlertAction>
        </Alert>
      )}

      <HistorialMetrics
        registrosFiltrados={registrosMostrados}
        totalGeneral={totalGeneral}
      />

      <HistorialFiltros
        busqueda={filtros.busqueda}
        onBusquedaChange={(v) => actualizarFiltro("busqueda", v)}
        tipoGasto={filtros.tipoGasto}
        onTipoGastoChange={(v) => actualizarFiltro("tipoGasto", v)}
        proveedorId={filtros.proveedorId}
        onProveedorIdChange={(v) => actualizarFiltro("proveedorId", v)}
        proveedoresOpciones={proveedoresOpciones}
        tieneSinProveedor
        fechaInicio={filtros.fechaInicio}
        onFechaInicioChange={(v) => actualizarFiltro("fechaInicio", v)}
        fechaFin={filtros.fechaFin}
        onFechaFinChange={(v) => actualizarFiltro("fechaFin", v)}
        rangoFechasInvalido={rangoFechasInvalido}
        filtrosActivos={filtrosActivos}
        onLimpiarFiltros={handleLimpiarFiltros}
        onActualizar={handleActualizar}
        actualizando={actualizando}
      />

      <div
        aria-busy={actualizando}
        className={cn(
          "transition-opacity w-full max-w-full min-w-0",
          actualizando && "opacity-60",
        )}
      >
        <HistorialTable
          registros={registrosMostrados}
          filtrosActivos={filtrosActivos}
          onVerDetalle={handleVerDetalle}
          onLimpiarFiltros={handleLimpiarFiltros}
        />
      </div>

      <HistorialDetalleDialog
        abierto={detalleAbierto}
        onAbiertoChange={setDetalleAbierto}
        registro={registroDetalle}
      />
    </div>
  );
}
