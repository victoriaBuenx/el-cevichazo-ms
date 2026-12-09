"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  CheckIcon,
  ProhibitIcon,
  WarningCircleIcon,
  XIcon,
} from "@phosphor-icons/react";
import {
  Alert,
  AlertAction,
  AlertDescription,
  AlertTitle,
} from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { ConfirmarAcción } from "@/components/shared/confirmarAcción";
import { cambiarEstadoGastoRecurrenteAction } from "@/actions/gastos-recurrentes/actions";
import { GastosRecurrentesMetrics } from "./gastosRecurrentesMetrics";
import {
  GastosRecurrentesFiltros,
  type FiltroEstadoGastoRecurrente,
  type FiltroFrecuenciaGastoRecurrente,
} from "./gastosRecurrentesFiltros";
import { GastosRecurrentesTable } from "./gastosRecurrentesTable";
import { GastosRecurrentesForm } from "./gastosRecurrentesForm";
import type { GastoRecurrente } from "@/types/gastoRecurrente";
import type { Proveedor } from "@/types/proveedor";
import type { Servicio } from "@/types/servicio";

interface GastosRecurrentesGridProps {
  initialGastos?: GastoRecurrente[];
  proveedores?: Proveedor[];
  servicios?: Servicio[];
  errorInicial?: string | null;
}

export function GastosRecurrentesGrid({
  initialGastos = [],
  proveedores = [],
  servicios = [],
  errorInicial = null,
}: GastosRecurrentesGridProps) {
  const router = useRouter();
  const [gastos, setGastos] = useState<GastoRecurrente[]>(initialGastos);
  const [prevInitialGastos, setPrevInitialGastos] =
    useState<GastoRecurrente[]>(initialGastos);

  if (initialGastos !== prevInitialGastos) {
    setPrevInitialGastos(initialGastos);
    setGastos(initialGastos);
  }

  const [busqueda, setBusqueda] = useState("");
  const [filtroEstado, setFiltroEstado] =
    useState<FiltroEstadoGastoRecurrente>("todos");
  const [filtroFrecuencia, setFiltroFrecuencia] =
    useState<FiltroFrecuenciaGastoRecurrente>("todas");

  const [formAbierto, setFormAbierto] = useState(false);
  const [gastoSeleccionado, setGastoSeleccionado] =
    useState<GastoRecurrente | null>(null);

  const [gastoParaEstado, setGastoParaEstado] =
    useState<GastoRecurrente | null>(null);
  const [confirmarDesactivar, setConfirmarDesactivar] = useState(false);
  const [confirmarActivar, setConfirmarActivar] = useState(false);
  const [cambiandoEstadoId, setCambiandoEstadoId] = useState<string | null>(
    null,
  );

  const [errorMensaje, setErrorMensaje] = useState<string | null>(errorInicial);
  const [prevErrorInicial, setPrevErrorInicial] = useState<string | null>(
    errorInicial,
  );

  if (errorInicial !== prevErrorInicial) {
    setPrevErrorInicial(errorInicial);
    setErrorMensaje(errorInicial);
  }

  const filtrosActivos =
    busqueda.trim() !== "" ||
    filtroEstado !== "todos" ||
    filtroFrecuencia !== "todas";

  const handleLimpiarFiltros = () => {
    setBusqueda("");
    setFiltroEstado("todos");
    setFiltroFrecuencia("todas");
  };

  const gastosFiltrados = useMemo(() => {
    const q = busqueda.trim().toLowerCase();

    return gastos.filter((g) => {
      if (q) {
        const coincideNombre = g.name.toLowerCase().includes(q);
        const coincideProveedor = g.supplierName?.toLowerCase().includes(q);
        const coincideServicio = g.serviceName?.toLowerCase().includes(q);

        if (!coincideNombre && !coincideProveedor && !coincideServicio) {
          return false;
        }
      }

      if (filtroEstado === "activos" && !g.isActive) return false;
      if (filtroEstado === "inactivos" && g.isActive) return false;

      if (
        filtroFrecuencia !== "todas" &&
        g.paymentFrequency !== filtroFrecuencia
      ) {
        return false;
      }

      return true;
    });
  }, [gastos, busqueda, filtroEstado, filtroFrecuencia]);

  const handleCrear = () => {
    setGastoSeleccionado(null);
    setFormAbierto(true);
  };

  const handleEditar = (gasto: GastoRecurrente) => {
    setGastoSeleccionado(gasto);
    setFormAbierto(true);
  };

  const handleFormularioExito = (gastoGuardado: GastoRecurrente) => {
    setErrorMensaje(null);
    setGastos((prev) => {
      const existe = prev.some((item) => item.id === gastoGuardado.id);
      if (existe) {
        return prev.map((item) =>
          item.id === gastoGuardado.id ? gastoGuardado : item,
        );
      }
      return [...prev, gastoGuardado];
    });
    router.refresh();
  };

  const handleSolicitarCambioEstado = (gasto: GastoRecurrente) => {
    setGastoParaEstado(gasto);
    if (gasto.isActive) {
      setConfirmarDesactivar(true);
    } else {
      setConfirmarActivar(true);
    }
  };

  const handleConfirmarCambioEstado = async (nuevoEstado: boolean) => {
    if (!gastoParaEstado) return;

    const objetivo = gastoParaEstado;
    setGastoParaEstado(null);
    setErrorMensaje(null);
    setCambiandoEstadoId(objetivo.id);

    try {
      const resultado = await cambiarEstadoGastoRecurrenteAction(
        objetivo.id,
        nuevoEstado,
      );

      if (!resultado.success || !resultado.gastoRecurrente) {
        setErrorMensaje(resultado.message);
        return;
      }

      const actualizado = resultado.gastoRecurrente;
      setGastos((prev) =>
        prev.map((item) => (item.id === actualizado.id ? actualizado : item)),
      );
      router.refresh();
    } catch {
      setErrorMensaje(
        "Ocurrió un error inesperado al cambiar el estado del gasto recurrente.",
      );
    } finally {
      setCambiandoEstadoId(null);
    }
  };

  return (
    <div className="flex flex-col gap-6 w-full max-w-full min-w-0">
      {errorMensaje && (
        <Alert
          variant="destructive"
          className="border-destructive/40 bg-destructive/5"
        >
          <WarningCircleIcon className="size-4" weight="fill" />
          <AlertTitle>Error en la operación</AlertTitle>
          <AlertDescription>{errorMensaje}</AlertDescription>
          <AlertAction>
            <Button
              type="button"
              variant="ghost"
              size="icon-xs"
              onClick={() => setErrorMensaje(null)}
              aria-label="Cerrar mensaje"
            >
              <XIcon className="size-3.5" />
            </Button>
          </AlertAction>
        </Alert>
      )}

      <GastosRecurrentesMetrics gastos={gastos} />

      <GastosRecurrentesFiltros
        busqueda={busqueda}
        onBusquedaChange={setBusqueda}
        filtroEstado={filtroEstado}
        onFiltroEstadoChange={setFiltroEstado}
        filtroFrecuencia={filtroFrecuencia}
        onFiltroFrecuenciaChange={setFiltroFrecuencia}
        onCrearGasto={handleCrear}
        onLimpiarFiltros={handleLimpiarFiltros}
        filtrosActivos={filtrosActivos}
      />

      <GastosRecurrentesTable
        gastos={gastosFiltrados}
        filtrosActivos={filtrosActivos}
        cambiandoEstadoId={cambiandoEstadoId}
        onEditar={handleEditar}
        onCambiarEstado={handleSolicitarCambioEstado}
      />

      <GastosRecurrentesForm
        open={formAbierto}
        onOpenChange={setFormAbierto}
        gastoToEdit={gastoSeleccionado}
        proveedores={proveedores}
        servicios={servicios}
        onSuccess={handleFormularioExito}
      />

      <ConfirmarAcción
        abierto={confirmarDesactivar}
        onAbiertoChange={setConfirmarDesactivar}
        variante="destructive"
        icono={<ProhibitIcon weight="duotone" />}
        titulo={`¿Desactivar el gasto recurrente "${gastoParaEstado?.name}"?`}
        descripción="La programación se marcará como inactiva y dejará de considerarse en los próximos vencimientos, conservando su información. Podrás activarla nuevamente en cualquier momento."
        textoConfirmar="Sí, desactivar"
        textoCancelar="No, mantener activo"
        onConfirmar={() => handleConfirmarCambioEstado(false)}
      />

      <ConfirmarAcción
        abierto={confirmarActivar}
        onAbiertoChange={setConfirmarActivar}
        variante="success"
        icono={<CheckIcon weight="duotone" />}
        titulo={`¿Activar el gasto recurrente "${gastoParaEstado?.name}"?`}
        descripción="La programación volverá a estar activa con su importe estimado, frecuencia y fechas de vencimiento."
        textoConfirmar="Sí, activar"
        textoCancelar="No, mantener inactivo"
        onConfirmar={() => handleConfirmarCambioEstado(true)}
      />
    </div>
  );
}
