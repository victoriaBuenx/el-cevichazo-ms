"use client";

import { useMemo, useState } from "react";
import {
  ArrowsClockwiseIcon,
  CalendarBlankIcon,
  CurrencyDollarIcon,
  PencilSimpleIcon,
  ReceiptIcon,
  RepeatIcon,
  StorefrontIcon,
  WarningCircleIcon,
  WrenchIcon,
} from "@phosphor-icons/react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Separator } from "@/components/ui/separator";
import {
  actualizarGastoRecurrenteAction,
  crearGastoRecurrenteAction,
} from "@/actions/gastos-recurrentes/actions";
import type { GastoRecurrente } from "@/types/gastoRecurrente";
import type { Proveedor } from "@/types/proveedor";
import {
  FRECUENCIAS_PAGO,
  type FrecuenciaPago,
  type Servicio,
} from "@/types/servicio";

interface GastosRecurrentesFormProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  gastoToEdit: GastoRecurrente | null;
  proveedores: Proveedor[];
  servicios: Servicio[];
  onSuccess: (gasto: GastoRecurrente) => void;
}

const selectClassName =
  "h-10 w-full rounded-md border border-input bg-input/20 pl-9 pr-3 text-sm transition-colors focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/30 focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer";

const iconClassName =
  "pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground";

export function GastosRecurrentesForm({
  open,
  onOpenChange,
  gastoToEdit,
  proveedores,
  servicios,
  onSuccess,
}: GastosRecurrentesFormProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-xl p-0 gap-0 overflow-hidden max-h-[90vh] flex flex-col">
        {open && (
          <GastosRecurrentesFormContent
            key={gastoToEdit?.id ?? "nuevo-gasto-recurrente"}
            gasto={gastoToEdit}
            proveedores={proveedores}
            servicios={servicios}
            onCerrar={() => onOpenChange(false)}
            onExito={onSuccess}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}

function GastosRecurrentesFormContent({
  gasto,
  proveedores,
  servicios,
  onCerrar,
  onExito,
}: {
  gasto: GastoRecurrente | null;
  proveedores: Proveedor[];
  servicios: Servicio[];
  onCerrar: () => void;
  onExito: (gasto: GastoRecurrente) => void;
}) {
  const esEdicion = Boolean(gasto);
  const hoy = new Date().toLocaleDateString("en-CA");

  const [nombre, setNombre] = useState(gasto?.name ?? "");
  const [importe, setImporte] = useState(
    gasto ? String(gasto.estimatedAmount) : "",
  );
  const [frecuencia, setFrecuencia] = useState<FrecuenciaPago>(
    gasto?.paymentFrequency ?? "mensual",
  );
  const [fechaInicio, setFechaInicio] = useState(
    gasto?.startDate ? gasto.startDate.split("T")[0] : hoy,
  );
  const [fechaVencimiento, setFechaVencimiento] = useState(
    gasto?.nextDueDate ? gasto.nextDueDate.split("T")[0] : hoy,
  );
  const [proveedorId, setProveedorId] = useState(gasto?.supplierId ?? "");
  const [servicioId, setServicioId] = useState(gasto?.serviceId ?? "");

  const [error, setError] = useState("");
  const [cargando, setCargando] = useState(false);

  // Solo se ofrecen registros activos; si el registro editado tiene asignado
  // uno inactivo, se muestra marcado para que el usuario lo reemplace.
  const proveedoresDisponibles = useMemo(() => {
    const activos = proveedores
      .filter((p) => p.isActive)
      .map((p) => ({ id: p.id, name: p.name, inactivo: false }));
    if (gasto?.supplierId && !activos.some((p) => p.id === gasto.supplierId)) {
      const actual = proveedores.find((p) => p.id === gasto.supplierId);
      activos.unshift({
        id: gasto.supplierId,
        name: `${actual?.name ?? gasto.supplierName ?? "Proveedor asignado"} (Inactivo)`,
        inactivo: true,
      });
    }
    return activos;
  }, [proveedores, gasto]);

  const serviciosDisponibles = useMemo(() => {
    const activos = servicios
      .filter((s) => s.isActive)
      .map((s) => ({ id: s.id, name: s.name, inactivo: false }));
    if (gasto?.serviceId && !activos.some((s) => s.id === gasto.serviceId)) {
      const actual = servicios.find((s) => s.id === gasto.serviceId);
      activos.unshift({
        id: gasto.serviceId,
        name: `${actual?.name ?? gasto.serviceName ?? "Servicio asignado"} (Inactivo)`,
        inactivo: true,
      });
    }
    return activos;
  }, [servicios, gasto]);

  const proveedorSeleccionadoInactivo = proveedoresDisponibles.some(
    (p) => p.id === proveedorId && p.inactivo,
  );
  const servicioSeleccionadoInactivo = serviciosDisponibles.some(
    (s) => s.id === servicioId && s.inactivo,
  );

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    const nombreLimpio = nombre.trim();
    if (!nombreLimpio) {
      setError("El nombre del gasto recurrente es obligatorio.");
      return;
    }

    const importeNum = Number(importe);
    if (
      !importe.trim() ||
      Number.isNaN(importeNum) ||
      !Number.isFinite(importeNum) ||
      importeNum < 0
    ) {
      setError(
        "El importe estimado debe ser un monto válido mayor o igual a $0.00.",
      );
      return;
    }

    if (!fechaInicio) {
      setError("La fecha de inicio es obligatoria.");
      return;
    }

    if (!fechaVencimiento) {
      setError("La próxima fecha de vencimiento es obligatoria.");
      return;
    }

    if (fechaVencimiento < fechaInicio) {
      setError(
        "La próxima fecha de vencimiento no puede ser anterior a la fecha de inicio.",
      );
      return;
    }

    if (proveedorSeleccionadoInactivo) {
      setError("El proveedor asignado está inactivo. Selecciona uno activo.");
      return;
    }

    if (servicioSeleccionadoInactivo) {
      setError("El servicio asignado está inactivo. Selecciona uno activo.");
      return;
    }

    setCargando(true);

    try {
      const payload = {
        name: nombreLimpio,
        estimatedAmount: importeNum,
        paymentFrequency: frecuencia,
        startDate: fechaInicio,
        nextDueDate: fechaVencimiento,
        supplierId: proveedorId || null,
        serviceId: servicioId || null,
      };

      const resultado = gasto
        ? await actualizarGastoRecurrenteAction(gasto.id, payload)
        : await crearGastoRecurrenteAction(payload);

      if (!resultado.success || !resultado.gastoRecurrente) {
        setError(resultado.message);
        return;
      }

      onExito(resultado.gastoRecurrente);
      onCerrar();
    } catch {
      setError("Ocurrió un error inesperado. Inténtalo de nuevo.");
    } finally {
      setCargando(false);
    }
  };

  return (
    <>
      <div className="bg-gradient-to-br from-primary/10 via-primary/5 to-transparent px-6 pt-6 pb-5 shrink-0">
        <div className="flex items-start gap-4">
          <div className="flex size-11 shrink-0 items-center justify-center rounded-full bg-primary/15 text-primary ring-1 ring-primary/20">
            {esEdicion ? (
              <PencilSimpleIcon className="size-5" weight="duotone" />
            ) : (
              <RepeatIcon className="size-5" weight="duotone" />
            )}
          </div>

          <DialogHeader className="gap-1.5 text-left">
            <DialogTitle className="font-semibold text-base">
              {esEdicion
                ? "Editar gasto recurrente"
                : "Registrar nuevo gasto recurrente"}
            </DialogTitle>

            <DialogDescription className="text-sm text-muted-foreground">
              {esEdicion
                ? "Actualiza los datos de la programación. El estado de activación se conserva sin cambios."
                : "Programa un gasto periódico con su importe estimado, frecuencia de pago y fechas de vencimiento."}
            </DialogDescription>
          </DialogHeader>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto">
        <div className="px-6 py-5">
          <FieldGroup className="gap-4">
            <Field>
              <FieldLabel
                htmlFor="gasto-nombre"
                className="text-sm font-medium"
              >
                Nombre del gasto *
              </FieldLabel>
              <div className="relative">
                <ReceiptIcon className={iconClassName} weight="duotone" />
                <Input
                  id="gasto-nombre"
                  value={nombre}
                  onChange={(e) => setNombre(e.target.value)}
                  placeholder="Ej. Renta del local, Nómina quincenal"
                  className="h-10 pl-9 text-sm"
                  maxLength={150}
                  disabled={cargando}
                  required
                />
              </div>
            </Field>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Field>
                <FieldLabel
                  htmlFor="gasto-importe"
                  className="text-sm font-medium"
                >
                  Importe ($ MXN) *
                </FieldLabel>
                <div className="relative">
                  <CurrencyDollarIcon
                    className={iconClassName}
                    weight="duotone"
                  />
                  <Input
                    id="gasto-importe"
                    type="number"
                    step="0.01"
                    min="0"
                    value={importe}
                    onChange={(e) => setImporte(e.target.value)}
                    placeholder="Ej. 1250.00"
                    className="h-10 pl-9 text-sm"
                    disabled={cargando}
                    required
                  />
                </div>
              </Field>

              <Field>
                <FieldLabel
                  htmlFor="gasto-frecuencia"
                  className="text-sm font-medium"
                >
                  Frecuencia de pago *
                </FieldLabel>
                <div className="relative">
                  <ArrowsClockwiseIcon
                    className={iconClassName}
                    weight="duotone"
                  />
                  <select
                    id="gasto-frecuencia"
                    value={frecuencia}
                    onChange={(e) =>
                      setFrecuencia(e.target.value as FrecuenciaPago)
                    }
                    disabled={cargando}
                    required
                    className={selectClassName}
                  >
                    {FRECUENCIAS_PAGO.map((f) => (
                      <option key={f.value} value={f.value}>
                        {f.label}
                      </option>
                    ))}
                  </select>
                </div>
              </Field>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Field>
                <FieldLabel
                  htmlFor="gasto-inicio"
                  className="text-sm font-medium"
                >
                  Fecha de inicio *
                </FieldLabel>
                <div className="relative">
                  <CalendarBlankIcon
                    className={iconClassName}
                    weight="duotone"
                  />
                  <Input
                    id="gasto-inicio"
                    type="date"
                    value={fechaInicio}
                    onChange={(e) => setFechaInicio(e.target.value)}
                    className="h-10 pl-9 text-sm"
                    disabled={cargando}
                    required
                  />
                </div>
              </Field>

              <Field>
                <FieldLabel
                  htmlFor="gasto-vencimiento"
                  className="text-sm font-medium"
                >
                  Próximo vencimiento *
                </FieldLabel>
                <div className="relative">
                  <CalendarBlankIcon
                    className={iconClassName}
                    weight="duotone"
                  />
                  <Input
                    id="gasto-vencimiento"
                    type="date"
                    value={fechaVencimiento}
                    min={fechaInicio || undefined}
                    onChange={(e) => setFechaVencimiento(e.target.value)}
                    className="h-10 pl-9 text-sm"
                    disabled={cargando}
                    required
                  />
                </div>
              </Field>
            </div>

            <Field>
              <FieldLabel
                htmlFor="gasto-proveedor"
                className="text-sm font-medium"
              >
                Proveedor asociado (opcional)
              </FieldLabel>
              <div className="relative">
                <StorefrontIcon className={iconClassName} weight="duotone" />
                <select
                  id="gasto-proveedor"
                  value={proveedorId}
                  onChange={(e) => setProveedorId(e.target.value)}
                  disabled={cargando}
                  className={selectClassName}
                >
                  <option value="">Sin proveedor asociado</option>
                  {proveedoresDisponibles.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
                </select>
              </div>
              {proveedorSeleccionadoInactivo && (
                <p className="mt-1 text-xs text-amber-700 dark:text-amber-400">
                  El proveedor asignado está inactivo. Selecciona un proveedor
                  activo o deja el gasto sin proveedor para guardar cambios.
                </p>
              )}
            </Field>

            <Field>
              <FieldLabel
                htmlFor="gasto-servicio"
                className="text-sm font-medium"
              >
                Servicio asociado (opcional)
              </FieldLabel>
              <div className="relative">
                <WrenchIcon className={iconClassName} weight="duotone" />
                <select
                  id="gasto-servicio"
                  value={servicioId}
                  onChange={(e) => setServicioId(e.target.value)}
                  disabled={cargando}
                  className={selectClassName}
                >
                  <option value="">Sin servicio asociado</option>
                  {serviciosDisponibles.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name}
                    </option>
                  ))}
                </select>
              </div>
              {servicioSeleccionadoInactivo && (
                <p className="mt-1 text-xs text-amber-700 dark:text-amber-400">
                  El servicio asignado está inactivo. Selecciona un servicio
                  activo o deja el gasto sin servicio para guardar cambios.
                </p>
              )}
            </Field>
          </FieldGroup>

          {error && (
            <div
              role="alert"
              className="mt-4 flex items-start gap-2 rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2.5 text-sm font-medium text-destructive"
            >
              <WarningCircleIcon
                className="size-4 shrink-0 mt-0.5"
                weight="fill"
              />
              <span>{error}</span>
            </div>
          )}
        </div>

        <Separator />

        <DialogFooter className="px-6 py-4 bg-muted/30 shrink-0">
          <Button
            type="button"
            variant="outline"
            size="lg"
            onClick={onCerrar}
            disabled={cargando}
            className="gap-1.5"
          >
            Cancelar
          </Button>

          <Button
            type="submit"
            size="lg"
            className="gap-1.5 font-semibold"
            disabled={cargando}
          >
            {cargando
              ? "Guardando..."
              : esEdicion
                ? "Guardar cambios"
                : "Registrar gasto"}
          </Button>
        </DialogFooter>
      </form>
    </>
  );
}
