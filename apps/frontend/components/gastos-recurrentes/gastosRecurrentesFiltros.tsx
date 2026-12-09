"use client";

import {
  MagnifyingGlassIcon,
  PlusIcon,
  XCircleIcon,
  FunnelIcon,
  ArrowsClockwiseIcon,
} from "@phosphor-icons/react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { FRECUENCIAS_PAGO, type FrecuenciaPago } from "@/types/servicio";

export type FiltroEstadoGastoRecurrente = "todos" | "activos" | "inactivos";
export type FiltroFrecuenciaGastoRecurrente = "todas" | FrecuenciaPago;

interface GastosRecurrentesFiltrosProps {
  busqueda: string;
  onBusquedaChange: (valor: string) => void;
  filtroEstado: FiltroEstadoGastoRecurrente;
  onFiltroEstadoChange: (filtro: FiltroEstadoGastoRecurrente) => void;
  filtroFrecuencia: FiltroFrecuenciaGastoRecurrente;
  onFiltroFrecuenciaChange: (frecuencia: FiltroFrecuenciaGastoRecurrente) => void;
  onCrearGasto: () => void;
  onLimpiarFiltros: () => void;
  filtrosActivos: boolean;
}

const ESTADOS: { id: FiltroEstadoGastoRecurrente; label: string }[] = [
  { id: "todos", label: "Todos" },
  { id: "activos", label: "Activos" },
  { id: "inactivos", label: "Inactivos" },
];

export function GastosRecurrentesFiltros({
  busqueda,
  onBusquedaChange,
  filtroEstado,
  onFiltroEstadoChange,
  filtroFrecuencia,
  onFiltroFrecuenciaChange,
  onCrearGasto,
  onLimpiarFiltros,
  filtrosActivos,
}: GastosRecurrentesFiltrosProps) {
  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex flex-1 flex-wrap items-center gap-2.5">
        <div className="relative w-full sm:max-w-xs md:max-w-sm">
          <MagnifyingGlassIcon
            className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground"
            weight="bold"
          />
          <Input
            value={busqueda}
            onChange={(e) => onBusquedaChange(e.target.value)}
            placeholder="Buscar por nombre, proveedor o servicio..."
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

        <div className="flex flex-wrap items-center gap-1.5">
          {ESTADOS.map((est) => {
            const activo = filtroEstado === est.id;
            return (
              <button
                key={est.id}
                type="button"
                onClick={() => onFiltroEstadoChange(est.id)}
                className={cn(
                  "inline-flex h-8 items-center rounded-md px-3 text-xs font-medium transition-colors cursor-pointer",
                  activo
                    ? "bg-primary text-primary-foreground shadow-xs"
                    : "bg-muted/60 text-muted-foreground hover:bg-muted hover:text-foreground",
                )}
              >
                {est.label}
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-1.5">
          <FunnelIcon
            className="size-3.5 text-muted-foreground hidden sm:block"
            weight="duotone"
          />
          <select
            value={filtroFrecuencia}
            onChange={(e) =>
              onFiltroFrecuenciaChange(
                e.target.value as FiltroFrecuenciaGastoRecurrente,
              )
            }
            aria-label="Filtrar por frecuencia de pago"
            className="h-8 rounded-md border border-border/70 bg-background px-2.5 text-xs font-medium text-foreground transition-colors hover:bg-muted/30 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring cursor-pointer"
          >
            <option value="todas">Todas las frecuencias</option>
            {FRECUENCIAS_PAGO.map((f) => (
              <option key={f.value} value={f.value}>
                {f.label}
              </option>
            ))}
          </select>
        </div>

        {filtrosActivos && (
          <button
            type="button"
            onClick={onLimpiarFiltros}
            className="inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground cursor-pointer transition-colors"
          >
            <ArrowsClockwiseIcon className="size-3.5" />
            <span>Limpiar</span>
          </button>
        )}
      </div>

      <div className="flex items-center justify-end shrink-0">
        <Button
          type="button"
          onClick={onCrearGasto}
          className="font-semibold gap-1.5 shadow-xs"
        >
          <PlusIcon className="size-4" weight="bold" />
          Registrar Gasto
        </Button>
      </div>
    </div>
  );
}
