"use client";

import {
  MagnifyingGlassIcon,
  XCircleIcon,
  FunnelIcon,
  ArrowsClockwiseIcon,
  CalendarBlankIcon,
  StorefrontIcon,
  WarningCircleIcon,
} from "@phosphor-icons/react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { SIN_PROVEEDOR, type TipoGastoHistorial } from "@/types/historial";

export type FiltroTipoGasto = "todos" | TipoGastoHistorial;

export interface OpcionProveedor {
  id: string;
  name: string;
}

interface HistorialFiltrosProps {
  busqueda: string;
  onBusquedaChange: (valor: string) => void;
  tipoGasto: FiltroTipoGasto;
  onTipoGastoChange: (tipo: FiltroTipoGasto) => void;
  proveedorId: string;
  onProveedorIdChange: (id: string) => void;
  proveedoresOpciones: OpcionProveedor[];
  tieneSinProveedor: boolean;
  fechaInicio: string;
  onFechaInicioChange: (fecha: string) => void;
  fechaFin: string;
  onFechaFinChange: (fecha: string) => void;
  rangoFechasInvalido: boolean;
  filtrosActivos: boolean;
  onLimpiarFiltros: () => void;
  onActualizar: () => void;
  actualizando: boolean;
}

const TIPOS_GASTO: { id: FiltroTipoGasto; label: string }[] = [
  { id: "todos", label: "Todos" },
  { id: "ticket", label: "Tickets" },
  { id: "servicio", label: "Servicios" },
  { id: "recurrente", label: "Recurrentes" },
];

export function HistorialFiltros({
  busqueda,
  onBusquedaChange,
  tipoGasto,
  onTipoGastoChange,
  proveedorId,
  onProveedorIdChange,
  proveedoresOpciones,
  tieneSinProveedor,
  fechaInicio,
  onFechaInicioChange,
  fechaFin,
  onFechaFinChange,
  rangoFechasInvalido,
  filtrosActivos,
  onLimpiarFiltros,
  onActualizar,
  actualizando,
}: HistorialFiltrosProps) {
  return (
    <div className="flex flex-col gap-3 rounded-xl border border-border/60 bg-card p-4 shadow-xs w-full max-w-full min-w-0">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative w-full sm:max-w-md">
          <MagnifyingGlassIcon
            className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground"
            weight="bold"
          />
          <Input
            value={busqueda}
            onChange={(e) => onBusquedaChange(e.target.value)}
            placeholder="Buscar por concepto, proveedor, folio o notas..."
            className="h-9 pl-9 pr-8 text-sm bg-background border-border/70"
          />
          {busqueda && (
            <button
              type="button"
              onClick={() => onBusquedaChange("")}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground cursor-pointer"
              aria-label="Limpiar búsqueda"
            >
              <XCircleIcon className="size-4" weight="fill" />
            </button>
          )}
        </div>

        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={onActualizar}
          disabled={actualizando}
          className="h-9 gap-1.5 font-medium shrink-0 self-start sm:self-auto"
        >
          <ArrowsClockwiseIcon
            className={cn("size-4", actualizando && "animate-spin")}
            weight="bold"
          />
          {actualizando ? "Actualizando..." : "Actualizar"}
        </Button>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 pt-2.5 border-t border-border/50">
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
            <FunnelIcon className="size-3.5" weight="duotone" />
            <span className="font-medium">Filtrar:</span>
          </div>

          <div
            role="group"
            aria-label="Filtrar por tipo de gasto"
            className="flex items-center rounded-lg bg-muted/50 p-0.5 border border-border/50"
          >
            {TIPOS_GASTO.map((t) => {
              const activo = tipoGasto === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => onTipoGastoChange(t.id)}
                  className={cn(
                    "px-2.5 py-1 text-xs font-medium rounded-md transition-colors cursor-pointer",
                    activo
                      ? "bg-background text-foreground shadow-xs font-semibold"
                      : "text-muted-foreground hover:text-foreground",
                  )}
                >
                  {t.label}
                </button>
              );
            })}
          </div>

          <div className="relative flex items-center">
            <StorefrontIcon
              className="pointer-events-none absolute left-2.5 size-3.5 text-muted-foreground"
              weight="duotone"
            />
            <select
              value={proveedorId}
              onChange={(e) => onProveedorIdChange(e.target.value)}
              aria-label="Filtrar por proveedor"
              className="h-8 rounded-lg border border-border/70 bg-background pl-8 pr-2.5 text-xs font-medium text-foreground transition-colors hover:bg-muted/30 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring cursor-pointer max-w-[220px]"
            >
              <option value="todos">Todos los proveedores</option>
              {proveedoresOpciones.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
              {tieneSinProveedor && (
                <option value={SIN_PROVEEDOR}>Sin proveedor asociado</option>
              )}
            </select>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <div className="relative flex items-center">
              <CalendarBlankIcon
                className="pointer-events-none absolute left-2.5 size-3.5 text-muted-foreground"
                weight="duotone"
              />
              <input
                type="date"
                value={fechaInicio}
                max={fechaFin || undefined}
                onChange={(e) => onFechaInicioChange(e.target.value)}
                aria-label="Fecha inicial"
                title="Fecha inicial"
                className={cn(
                  "h-8 rounded-lg border bg-background pl-8 pr-2 text-xs font-medium text-foreground transition-colors hover:bg-muted/30 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring cursor-pointer",
                  rangoFechasInvalido
                    ? "border-destructive text-destructive"
                    : "border-border/70",
                )}
              />
            </div>

            <span className="text-xs text-muted-foreground">a</span>

            <div className="relative flex items-center">
              <CalendarBlankIcon
                className="pointer-events-none absolute left-2.5 size-3.5 text-muted-foreground"
                weight="duotone"
              />
              <input
                type="date"
                value={fechaFin}
                min={fechaInicio || undefined}
                onChange={(e) => onFechaFinChange(e.target.value)}
                aria-label="Fecha final"
                title="Fecha final"
                className={cn(
                  "h-8 rounded-lg border bg-background pl-8 pr-2 text-xs font-medium text-foreground transition-colors hover:bg-muted/30 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring cursor-pointer",
                  rangoFechasInvalido
                    ? "border-destructive text-destructive"
                    : "border-border/70",
                )}
              />
            </div>
          </div>
        </div>

        {filtrosActivos && (
          <button
            type="button"
            onClick={onLimpiarFiltros}
            className="inline-flex items-center gap-1 text-xs font-medium text-muted-foreground hover:text-foreground cursor-pointer transition-colors"
          >
            <ArrowsClockwiseIcon className="size-3.5" />
            <span>Limpiar filtros</span>
          </button>
        )}
      </div>

      {rangoFechasInvalido && (
        <div className="flex items-center gap-2 rounded-lg border border-destructive/30 bg-destructive/5 px-3 py-2 text-xs font-medium text-destructive">
          <WarningCircleIcon className="size-4 shrink-0" weight="fill" />
          <span>
            La fecha inicial no puede ser posterior a la fecha final. Ajusta el
            rango para ver resultados.
          </span>
        </div>
      )}
    </div>
  );
}
