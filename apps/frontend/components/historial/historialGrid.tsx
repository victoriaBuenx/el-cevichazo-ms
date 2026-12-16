"use client";

import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { WarningCircleIcon, XIcon } from "@phosphor-icons/react";
import {
  Alert,
  AlertAction,
  AlertDescription,
  AlertTitle,
} from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import type { GastoRecurrente } from "@/types/gastoRecurrente";
import type { RegistroHistorial } from "@/types/historial";
import type { Proveedor } from "@/types/proveedor";
import type { Servicio } from "@/types/servicio";
import type { Ticket } from "@/types/ticket";
import { construirHistorial } from "./historialUtils";
import { HistorialMetrics } from "./historialMetrics";
import {
  HistorialFiltros,
  type FiltroTipoGasto,
  type OpcionProveedor,
} from "./historialFiltros";
import { HistorialTable } from "./historialTable";
import { HistorialDetalleDialog } from "./historialDetalleDialog";

interface HistorialGridProps {
  initialTickets?: Ticket[];
  initialServicios?: Servicio[];
  initialGastosRecurrentes?: GastoRecurrente[];
  proveedores?: Proveedor[];
  errorInicial?: string | null;
}

export function HistorialGrid({
  initialTickets = [],
  initialServicios = [],
  initialGastosRecurrentes = [],
  proveedores = [],
  errorInicial = null,
}: HistorialGridProps) {
  const router = useRouter();
  const [actualizando, startTransition] = useTransition();

  const [busqueda, setBusqueda] = useState("");
  const [tipoGasto, setTipoGasto] = useState<FiltroTipoGasto>("todos");
  const [proveedorId, setProveedorId] = useState<string>("todos");
  const [fechaInicio, setFechaInicio] = useState("");
  const [fechaFin, setFechaFin] = useState("");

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

  const registros = useMemo(
    () =>
      construirHistorial(
        initialTickets,
        initialServicios,
        initialGastosRecurrentes,
        proveedores,
      ),
    [initialTickets, initialServicios, initialGastosRecurrentes, proveedores],
  );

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

  const tieneSinProveedor = useMemo(
    () => registros.some((r) => !r.proveedorId),
    [registros],
  );

  const rangoFechasInvalido = Boolean(
    fechaInicio && fechaFin && fechaInicio > fechaFin,
  );

  const filtrosActivos =
    busqueda.trim() !== "" ||
    tipoGasto !== "todos" ||
    proveedorId !== "todos" ||
    fechaInicio !== "" ||
    fechaFin !== "";

  const handleLimpiarFiltros = () => {
    setBusqueda("");
    setTipoGasto("todos");
    setProveedorId("todos");
    setFechaInicio("");
    setFechaFin("");
  };

  const handleActualizar = () => {
    setErrorMensaje(null);
    startTransition(() => {
      router.refresh();
    });
  };

  const registrosFiltrados = useMemo(() => {
    if (rangoFechasInvalido) return [];

    const q = busqueda.trim().toLowerCase();

    return registros.filter((r) => {
      if (tipoGasto !== "todos" && r.tipoGasto !== tipoGasto) {
        return false;
      }

      if (proveedorId === "__sin_proveedor__") {
        if (r.proveedorId) return false;
      } else if (proveedorId !== "todos") {
        if (r.proveedorId !== proveedorId) return false;
      }

      if (fechaInicio && (!r.fecha || r.fecha < fechaInicio)) {
        return false;
      }

      if (fechaFin && (!r.fecha || r.fecha > fechaFin)) {
        return false;
      }

      if (q) {
        const coincideConcepto = r.concepto.toLowerCase().includes(q);
        const coincideProveedor =
          r.proveedorNombre?.toLowerCase().includes(q) ?? false;
        const coincideFolio = r.folio?.toLowerCase().includes(q) ?? false;
        const coincideDetalle =
          r.detalleSecundario?.toLowerCase().includes(q) ?? false;

        if (
          !coincideConcepto &&
          !coincideProveedor &&
          !coincideFolio &&
          !coincideDetalle
        ) {
          return false;
        }
      }

      return true;
    });
  }, [
    registros,
    busqueda,
    tipoGasto,
    proveedorId,
    fechaInicio,
    fechaFin,
    rangoFechasInvalido,
  ]);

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
        registrosFiltrados={registrosFiltrados}
        totalGeneral={registros.length}
      />

      <HistorialFiltros
        busqueda={busqueda}
        onBusquedaChange={setBusqueda}
        tipoGasto={tipoGasto}
        onTipoGastoChange={setTipoGasto}
        proveedorId={proveedorId}
        onProveedorIdChange={setProveedorId}
        proveedoresOpciones={proveedoresOpciones}
        tieneSinProveedor={tieneSinProveedor}
        fechaInicio={fechaInicio}
        onFechaInicioChange={setFechaInicio}
        fechaFin={fechaFin}
        onFechaFinChange={setFechaFin}
        rangoFechasInvalido={rangoFechasInvalido}
        filtrosActivos={filtrosActivos}
        onLimpiarFiltros={handleLimpiarFiltros}
        onActualizar={handleActualizar}
        actualizando={actualizando}
      />

      <HistorialTable
        registros={registrosFiltrados}
        filtrosActivos={filtrosActivos}
        onVerDetalle={handleVerDetalle}
        onLimpiarFiltros={handleLimpiarFiltros}
      />

      <HistorialDetalleDialog
        abierto={detalleAbierto}
        onAbiertoChange={setDetalleAbierto}
        registro={registroDetalle}
      />
    </div>
  );
}
