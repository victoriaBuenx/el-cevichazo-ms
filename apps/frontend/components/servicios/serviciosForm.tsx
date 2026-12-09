"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  WrenchIcon,
  PencilSimpleIcon,
  StorefrontIcon,
  CurrencyDollarIcon,
  CalendarBlankIcon,
  ArrowsClockwiseIcon,
  BellRingingIcon,
  ChatCenteredTextIcon,
  WarningCircleIcon,
} from "@phosphor-icons/react";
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
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Separator } from "@/components/ui/separator";
import {
  crearServicioAction,
  actualizarServicioAction,
} from "@/actions/servicios/actions";
import {
  FRECUENCIAS_PAGO,
  type FrecuenciaPago,
  type Servicio,
} from "@/types/servicio";
import type { Proveedor } from "@/types/proveedor";

interface ServiciosFormProps {
  abierto: boolean;
  onAbiertoChange: (abierto: boolean) => void;
  servicio?: Servicio | null;
  proveedores?: Proveedor[];
  onExito?: (mensaje: string, servicio?: Servicio) => void;
}

export function ServiciosForm({
  abierto,
  onAbiertoChange,
  servicio,
  proveedores = [],
  onExito,
}: ServiciosFormProps) {
  const esEdicion = Boolean(servicio);

  return (
    <Dialog open={abierto} onOpenChange={onAbiertoChange}>
      <DialogContent className="sm:max-w-xl p-0 gap-0 overflow-hidden max-h-[90vh] flex flex-col">
        {abierto && (
          <ServiciosFormContent
            key={servicio?.id ?? "nuevo-servicio"}
            esEdicion={esEdicion}
            servicio={servicio}
            proveedores={proveedores}
            onCerrar={() => onAbiertoChange(false)}
            onExito={onExito}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}

function ServiciosFormContent({
  esEdicion,
  servicio,
  proveedores = [],
  onCerrar,
  onExito,
}: {
  esEdicion: boolean;
  servicio?: Servicio | null;
  proveedores?: Proveedor[];
  onCerrar: () => void;
  onExito?: (mensaje: string, servicio?: Servicio) => void;
}) {
  const router = useRouter();

  const [nombre, setNombre] = useState(servicio?.name ?? "");
  const [descripcion, setDescripcion] = useState(servicio?.description ?? "");
  const [proveedorId, setProveedorId] = useState(servicio?.supplierId ?? "");
  const [importe, setImporte] = useState(
    servicio?.amount !== null && servicio?.amount !== undefined
      ? String(servicio.amount)
      : "",
  );
  const [frecuencia, setFrecuencia] = useState<FrecuenciaPago>(
    servicio?.paymentFrequency ?? "mensual",
  );
  const [fechaVencimiento, setFechaVencimiento] = useState(
    servicio?.nextDueDate ? servicio.nextDueDate.split("T")[0] : "",
  );
  const [recordatorioActivo, setRecordatorioActivo] = useState(
    Boolean(servicio?.reminderEnabled),
  );
  const [diasRecordatorio, setDiasRecordatorio] = useState(
    servicio?.reminderDaysBefore !== null &&
      servicio?.reminderDaysBefore !== undefined
      ? String(servicio.reminderDaysBefore)
      : "",
  );

  const [error, setError] = useState("");
  const [cargando, setCargando] = useState(false);

  const proveedoresDisponibles = useMemo(() => {
    const activos = proveedores.filter((p) => p.isActive);
    if (
      servicio?.supplierId &&
      !activos.some((p) => p.id === servicio.supplierId)
    ) {
      const proveedorActual = proveedores.find(
        (p) => p.id === servicio.supplierId,
      );
      return [
        {
          id: servicio.supplierId,
          name: `${proveedorActual?.name ?? servicio.supplierName ?? "Proveedor asignado"} (Inactivo)`,
          isInactive: true,
        },
        ...activos.map((p) => ({ id: p.id, name: p.name, isInactive: false })),
      ];
    }

    return activos.map((p) => ({ id: p.id, name: p.name, isInactive: false }));
  }, [proveedores, servicio]);

  const proveedorSeleccionadoInactivo = useMemo(
    () =>
      proveedoresDisponibles.find((p) => p.id === proveedorId)?.isInactive ??
      false,
    [proveedoresDisponibles, proveedorId],
  );

  const handleToggleRecordatorio = (checked: boolean) => {
    setRecordatorioActivo(checked);
    if (checked && !diasRecordatorio) {
      setDiasRecordatorio("3");
    }
    if (!checked) {
      setDiasRecordatorio("");
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    const nombreLimpio = nombre.trim();
    if (!nombreLimpio) {
      setError("El nombre del servicio es obligatorio.");
      return;
    }

    let importeNum: number | null = null;
    if (importe.trim() !== "") {
      const parsed = Number(importe);
      if (Number.isNaN(parsed) || !Number.isFinite(parsed) || parsed < 0) {
        setError("El importe debe ser un monto válido mayor o igual a $0.00.");
        return;
      }
      importeNum = parsed;
    }

    let diasNum: number | null = null;
    if (recordatorioActivo) {
      const parsedDays = Number(diasRecordatorio);
      if (
        !diasRecordatorio.trim() ||
        !Number.isInteger(parsedDays) ||
        parsedDays < 1 ||
        parsedDays > 365
      ) {
        setError(
          "Indica entre 1 y 365 días de anticipación para el recordatorio.",
        );
        return;
      }
      diasNum = parsedDays;
    }

    setCargando(true);

    try {
      const payload = {
        name: nombreLimpio,
        description: descripcion.trim() || null,
        supplierId: proveedorId || null,
        amount: importeNum,
        paymentFrequency: frecuencia,
        nextDueDate: fechaVencimiento || null,
        reminderEnabled: recordatorioActivo,
        reminderDaysBefore: recordatorioActivo ? diasNum : null,
      };

      const resultado =
        esEdicion && servicio
          ? await actualizarServicioAction({
              id: servicio.id,
              ...payload,
            })
          : await crearServicioAction(payload);

      if (!resultado.success) {
        setError(resultado.message);
        return;
      }

      onExito?.(resultado.message, resultado.servicio);
      onCerrar();
      router.refresh();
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
              <WrenchIcon className="size-5" weight="duotone" />
            )}
          </div>

          <DialogHeader className="gap-1.5 text-left">
            <DialogTitle className="font-semibold text-base">
              {esEdicion ? "Editar servicio" : "Registrar nuevo servicio"}
            </DialogTitle>

            <DialogDescription className="text-sm text-muted-foreground">
              {esEdicion
                ? "Actualiza los datos del servicio, su frecuencia de pago y configuración de recordatorios."
                : "Registra un servicio periódico u operativo para controlar fechas de vencimiento e importes."}
            </DialogDescription>
          </DialogHeader>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto">
        <div className="px-6 py-5">
          <FieldGroup className="gap-4">
            <Field>
              <FieldLabel htmlFor="servicio-nombre" className="text-sm font-medium">
                Nombre del servicio *
              </FieldLabel>
              <div className="relative">
                <WrenchIcon
                  className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground"
                  weight="duotone"
                />
                <Input
                  id="servicio-nombre"
                  value={nombre}
                  onChange={(e) => setNombre(e.target.value)}
                  placeholder="Ej. Energía eléctrica (CFE), Internet fibra óptica"
                  className="h-10 pl-9 text-sm"
                  maxLength={150}
                  disabled={cargando}
                  required
                />
              </div>
            </Field>

            <Field>
              <div className="flex items-center justify-between">
                <FieldLabel
                  htmlFor="servicio-descripcion"
                  className="text-sm font-medium"
                >
                  Descripción
                </FieldLabel>
                <span className="text-[11px] text-muted-foreground">
                  {descripcion.length}/500
                </span>
              </div>
              <div className="relative">
                <ChatCenteredTextIcon
                  className="pointer-events-none absolute left-3 top-3 size-4 text-muted-foreground"
                  weight="duotone"
                />
                <textarea
                  id="servicio-descripcion"
                  value={descripcion}
                  onChange={(e) => setDescripcion(e.target.value)}
                  placeholder="Número de contrato, medidor, referencia de pago o notas relevantes..."
                  className="flex min-h-[82px] w-full rounded-md border border-input bg-input/20 pl-9 pr-3 py-2 text-sm transition-colors placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/30 focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-50"
                  maxLength={500}
                  disabled={cargando}
                />
              </div>
            </Field>

            <Field>
              <FieldLabel
                htmlFor="servicio-proveedor"
                className="text-sm font-medium"
              >
                Proveedor asociado (opcional)
              </FieldLabel>
              <div className="relative">
                <StorefrontIcon
                  className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground"
                  weight="duotone"
                />
                <select
                  id="servicio-proveedor"
                  value={proveedorId}
                  onChange={(e) => setProveedorId(e.target.value)}
                  disabled={cargando}
                  className="h-10 w-full rounded-md border border-input bg-input/20 pl-9 pr-3 text-sm transition-colors focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/30 focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer"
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
                  activo o deja el servicio sin proveedor para guardar cambios.
                </p>
              )}
            </Field>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Field>
                <FieldLabel
                  htmlFor="servicio-importe"
                  className="text-sm font-medium"
                >
                  Importe ($ MXN)
                </FieldLabel>
                <div className="relative">
                  <CurrencyDollarIcon
                    className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground"
                    weight="duotone"
                  />
                  <Input
                    id="servicio-importe"
                    type="number"
                    step="0.01"
                    min="0"
                    value={importe}
                    onChange={(e) => setImporte(e.target.value)}
                    placeholder="Opcional (ej. 1250.00)"
                    className="h-10 pl-9 text-sm"
                    disabled={cargando}
                  />
                </div>
              </Field>

              <Field>
                <FieldLabel
                  htmlFor="servicio-frecuencia"
                  className="text-sm font-medium"
                >
                  Frecuencia de pago *
                </FieldLabel>
                <div className="relative">
                  <ArrowsClockwiseIcon
                    className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground"
                    weight="duotone"
                  />
                  <select
                    id="servicio-frecuencia"
                    value={frecuencia}
                    onChange={(e) =>
                      setFrecuencia(e.target.value as FrecuenciaPago)
                    }
                    disabled={cargando}
                    required
                    className="h-10 w-full rounded-md border border-input bg-input/20 pl-9 pr-3 text-sm transition-colors focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/30 focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer"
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

            <Field>
              <FieldLabel
                htmlFor="servicio-vencimiento"
                className="text-sm font-medium"
              >
                Próxima fecha de vencimiento
              </FieldLabel>
              <div className="relative">
                <CalendarBlankIcon
                  className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground"
                  weight="duotone"
                />
                <Input
                  id="servicio-vencimiento"
                  type="date"
                  value={fechaVencimiento}
                  onChange={(e) => setFechaVencimiento(e.target.value)}
                  className="h-10 pl-9 text-sm"
                  disabled={cargando}
                />
              </div>
            </Field>

            <Separator />

            <div className="rounded-lg border border-border/70 bg-muted/20 p-4 flex flex-col gap-3">
              <div className="flex items-start gap-3">
                <Checkbox
                  id="servicio-recordatorio"
                  checked={recordatorioActivo}
                  onCheckedChange={(checked) =>
                    handleToggleRecordatorio(Boolean(checked))
                  }
                  disabled={cargando}
                  className="mt-0.5"
                />
                <div className="flex flex-col gap-0.5">
                  <label
                    htmlFor="servicio-recordatorio"
                    className="inline-flex items-center gap-1.5 text-sm font-medium text-foreground cursor-pointer"
                  >
                    <BellRingingIcon
                      className="size-4 text-primary"
                      weight="duotone"
                    />
                    <span>Activar recordatorio de vencimiento</span>
                  </label>
                  <p className="text-xs text-muted-foreground">
                    Configura con cuántos días de anticipación se debe alertar
                    antes de la fecha de pago.
                  </p>
                </div>
              </div>

              {recordatorioActivo && (
                <Field className="pl-7">
                  <FieldLabel
                    htmlFor="servicio-dias-recordatorio"
                    className="text-xs font-semibold text-foreground"
                  >
                    Días de anticipación (1 - 365) *
                  </FieldLabel>
                  <Input
                    id="servicio-dias-recordatorio"
                    type="number"
                    min={1}
                    max={365}
                    step={1}
                    value={diasRecordatorio}
                    onChange={(e) => setDiasRecordatorio(e.target.value)}
                    placeholder="Ej. 3"
                    className="h-9 max-w-[180px] text-sm bg-background"
                    disabled={cargando}
                    required={recordatorioActivo}
                  />
                </Field>
              )}
            </div>
          </FieldGroup>

          {error && (
            <div
              role="alert"
              className="mt-4 flex items-start gap-2 rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2.5 text-sm font-medium text-destructive"
            >
              <WarningCircleIcon className="size-4 shrink-0 mt-0.5" weight="fill" />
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
                : "Registrar servicio"}
          </Button>
        </DialogFooter>
      </form>
    </>
  );
}
