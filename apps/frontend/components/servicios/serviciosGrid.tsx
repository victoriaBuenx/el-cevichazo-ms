"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  ProhibitIcon,
  CheckIcon,
  WarningCircleIcon,
  XIcon,
} from "@phosphor-icons/react";
import { Alert, AlertAction, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { ConfirmarAcción } from "@/components/shared/confirmarAcción";
import { cambiarEstatusServicioAction } from "@/actions/servicios/actions";
import { ServiciosMetrics } from "./serviciosMetrics";
import {
  ServiciosFiltros,
  type FiltroEstadoServicio,
  type FiltroFrecuenciaServicio,
} from "./serviciosFiltros";
import { ServiciosTable } from "./serviciosTable";
import { ServiciosForm } from "./serviciosForm";
import type { Servicio } from "@/types/servicio";
import type { Proveedor } from "@/types/proveedor";

interface ServiciosGridProps {
  initialServicios?: Servicio[];
  proveedores?: Proveedor[];
  errorInicial?: string | null;
}

export function ServiciosGrid({
  initialServicios = [],
  proveedores = [],
  errorInicial = null,
}: ServiciosGridProps) {
  const router = useRouter();
  const [servicios, setServicios] = useState<Servicio[]>(initialServicios);
  const [prevInitialServicios, setPrevInitialServicios] =
    useState<Servicio[]>(initialServicios);

  if (initialServicios !== prevInitialServicios) {
    setPrevInitialServicios(initialServicios);
    setServicios(initialServicios);
  }

  const [busqueda, setBusqueda] = useState("");
  const [filtroEstado, setFiltroEstado] =
    useState<FiltroEstadoServicio>("todos");
  const [filtroFrecuencia, setFiltroFrecuencia] =
    useState<FiltroFrecuenciaServicio>("todas");

  const [formAbierto, setFormAbierto] = useState(false);
  const [servicioSeleccionado, setServicioSeleccionado] =
    useState<Servicio | null>(null);

  const [servicioParaEstado, setServicioParaEstado] =
    useState<Servicio | null>(null);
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

  const serviciosFiltrados = useMemo(() => {
    const q = busqueda.trim().toLowerCase();

    return servicios.filter((s) => {
      if (q) {
        const coincideNombre = s.name.toLowerCase().includes(q);
        const coincideDescripcion = s.description?.toLowerCase().includes(q);
        const coincideProveedor = s.supplierName?.toLowerCase().includes(q);

        if (!coincideNombre && !coincideDescripcion && !coincideProveedor) {
          return false;
        }
      }

      if (filtroEstado === "activos" && !s.isActive) return false;
      if (filtroEstado === "inactivos" && s.isActive) return false;

      if (
        filtroFrecuencia !== "todas" &&
        s.paymentFrequency !== filtroFrecuencia
      ) {
        return false;
      }

      return true;
    });
  }, [servicios, busqueda, filtroEstado, filtroFrecuencia]);

  const resolverNombreProveedor = (servicio: Servicio): Servicio => {
    if (!servicio.supplierId) {
      return { ...servicio, supplierName: null };
    }
    if (servicio.supplierName) {
      return servicio;
    }
    const proveedorEncontrado = proveedores.find(
      (p) => p.id === servicio.supplierId,
    );
    return {
      ...servicio,
      supplierName: proveedorEncontrado?.name ?? null,
    };
  };

  const handleCrear = () => {
    setServicioSeleccionado(null);
    setFormAbierto(true);
  };

  const handleEditar = (servicio: Servicio) => {
    setServicioSeleccionado(servicio);
    setFormAbierto(true);
  };

  const handleFormularioExito = (_mensaje: string, servicioGuardado?: Servicio) => {
    setErrorMensaje(null);

    if (servicioGuardado) {
      const normalizado = resolverNombreProveedor(servicioGuardado);
      setServicios((prev) => {
        const existe = prev.some((item) => item.id === normalizado.id);
        if (existe) {
          return prev.map((item) =>
            item.id === normalizado.id ? normalizado : item,
          );
        }
        return [...prev, normalizado];
      });
    }
  };

  const handleSolicitarCambioEstado = (servicio: Servicio) => {
    setServicioParaEstado(servicio);
    if (servicio.isActive) {
      setConfirmarDesactivar(true);
    } else {
      setConfirmarActivar(true);
    }
  };

  const handleConfirmarCambioEstado = async (nuevoEstado: boolean) => {
    if (!servicioParaEstado) return;

    const objetivo = servicioParaEstado;
    setServicioParaEstado(null);
    setErrorMensaje(null);
    setCambiandoEstadoId(objetivo.id);

    try {
      const resultado = await cambiarEstatusServicioAction({
        id: objetivo.id,
        isActive: nuevoEstado,
      });

      if (!resultado.success) {
        setErrorMensaje(resultado.message);
        return;
      }

      setServicios((prev) =>
        prev.map((item) =>
          item.id === objetivo.id ? { ...item, isActive: nuevoEstado } : item,
        ),
      );
      router.refresh();
    } catch {
      setErrorMensaje(
        "Ocurrió un error inesperado al cambiar el estado del servicio.",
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

      <ServiciosMetrics servicios={servicios} />

      <ServiciosFiltros
        busqueda={busqueda}
        onBusquedaChange={setBusqueda}
        filtroEstado={filtroEstado}
        onFiltroEstadoChange={setFiltroEstado}
        filtroFrecuencia={filtroFrecuencia}
        onFiltroFrecuenciaChange={setFiltroFrecuencia}
        onCrearServicio={handleCrear}
        onLimpiarFiltros={handleLimpiarFiltros}
        filtrosActivos={filtrosActivos}
      />

      <ServiciosTable
        servicios={serviciosFiltrados}
        filtrosActivos={filtrosActivos}
        cambiandoEstadoId={cambiandoEstadoId}
        onEditar={handleEditar}
        onCambiarEstado={handleSolicitarCambioEstado}
      />

      <ServiciosForm
        abierto={formAbierto}
        onAbiertoChange={setFormAbierto}
        servicio={servicioSeleccionado}
        proveedores={proveedores}
        onExito={handleFormularioExito}
      />

      <ConfirmarAcción
        abierto={confirmarDesactivar}
        onAbiertoChange={setConfirmarDesactivar}
        variante="destructive"
        icono={<ProhibitIcon weight="duotone" />}
        titulo={`¿Desactivar el servicio "${servicioParaEstado?.name}"?`}
        descripción="El servicio se marcará como inactivo y dejará de generar alertas operativas, conservando su historial. Podrás activarlo nuevamente en cualquier momento."
        textoConfirmar="Sí, desactivar"
        textoCancelar="No, mantener activo"
        onConfirmar={() => handleConfirmarCambioEstado(false)}
      />

      <ConfirmarAcción
        abierto={confirmarActivar}
        onAbiertoChange={setConfirmarActivar}
        variante="success"
        icono={<CheckIcon weight="duotone" />}
        titulo={`¿Activar el servicio "${servicioParaEstado?.name}"?`}
        descripción="El servicio volverá a estar activo en el catálogo con su configuración de frecuencia y recordatorios."
        textoConfirmar="Sí, activar"
        textoCancelar="No, mantener inactivo"
        onConfirmar={() => handleConfirmarCambioEstado(true)}
      />
    </div>
  );
}
