"use client";

import {
  FunnelIcon,
  ArrowsClockwiseIcon,
  CalendarBlankIcon,
  StorefrontIcon,
  WarningCircleIcon,
  MoneyIcon,
  CheckCircleIcon,
} from "@phosphor-icons/react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type {
  FiltroEstadoAnalisis,
  FiltroMetodoAnalisis,
  FiltrosAnalisis,
  PeriodoPresetAnalisis,
} from "@/types/analisis";

export interface OpcionProveedorAnalisis {
  id: string;
  name: string;
}

interface AnalisisFiltrosProps {
  filtros: FiltrosAnalisis;
  proveedoresOpciones: OpcionProveedorAnalisis[];
  rangoFechasInvalido: boolean;
  filtrosActivos: boolean;
  actualizando: boolean;
  onPresetChange: (preset: PeriodoPresetAnalisis) => void;
  onFechaInicioChange: (fecha: string) => void;
  onFechaFinChange: (fecha: string) => void;
  onProveedorChange: (proveedorId: string) => void;
  onMetodoPagoChange: (metodo: FiltroMetodoAnalisis) => void;
  onEstadoPagoChange: (estado: FiltroEstadoAnalisis) => void;
  onRestablecerFiltros: () => void;
  onActualizar: () => void;
}

const PRESETS_PERIODO: { id: PeriodoPresetAnalisis; label: string }[] = [
  { id: "todos", label: "Todo" },
  { id: "este_mes", label: "Este mes" },
  { id: "mes_anterior", label: "Mes anterior" },
  { id: "este_anio", label: "Este año" },
];

export function AnalisisFiltros({
  filtros,
  proveedoresOpciones,
  rangoFechasInvalido,
  filtrosActivos,
  actualizando,
  onPresetChange,
  onFechaInicioChange,
  onFechaFinChange,
  onProveedorChange,
  onMetodoPagoChange,
  onEstadoPagoChange,
  onRestablecerFiltros,
  onActualizar,
}: AnalisisFiltrosProps) {
  return (
    <div className="flex flex-col gap-3 rounded-xl border border-border/60 bg-card p-4 shadow-xs w-full max-w-full min-w-0">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-medium text-muted-foreground mr-0.5">
            Periodo:
          </span>
          <div
            role="group"
            aria-label="Seleccionar periodo de consulta"
            className="flex flex-wrap items-center rounded-lg bg-muted/50 p-0.5 border border-border/50"
          >
            {PRESETS_PERIODO.map((p) => {
              const activo = filtros.periodo === p.id;
              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => onPresetChange(p.id)}
                  className={cn(
                    "px-2.5 py-1 text-xs font-medium rounded-md transition-colors cursor-pointer",
                    activo
                      ? "bg-background text-foreground shadow-xs font-semibold"
                      : "text-muted-foreground hover:text-foreground",
                  )}
                >
                  {p.label}
                </button>
              );
            })}
            {filtros.periodo === "personalizado" && (
              <span className="px-2.5 py-1 text-xs font-semibold rounded-md bg-background text-primary shadow-xs">
                Personalizado
              </span>
            )}
          </div>
        </div>

        <div className="flex items-center gap-2 self-start lg:self-auto">
          {filtrosActivos && (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={onRestablecerFiltros}
              className="h-8 gap-1.5 text-xs text-muted-foreground hover:text-foreground"
            >
              <ArrowsClockwiseIcon className="size-3.5" />
              Restablecer filtros
            </Button>
          )}

          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={onActualizar}
            disabled={actualizando}
            className="h-8 gap-1.5 text-xs font-medium shrink-0"
          >
            <ArrowsClockwiseIcon
              className={cn("size-3.5", actualizando && "animate-spin")}
              weight="bold"
            />
            {actualizando ? "Actualizando..." : "Actualizar"}
          </Button>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2.5 pt-2.5 border-t border-border/50">
        <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
          <FunnelIcon className="size-3.5" weight="duotone" />
          <span className="font-medium">Filtros:</span>
        </div>

        {/* Rango de fechas */}
        <div className="flex flex-wrap items-center gap-1.5">
          <div className="relative flex items-center">
            <CalendarBlankIcon
              className="pointer-events-none absolute left-2.5 size-3.5 text-muted-foreground"
              weight="duotone"
            />
            <input
              type="date"
              value={filtros.fechaInicio}
              max={filtros.fechaFin || undefined}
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
              value={filtros.fechaFin}
              min={filtros.fechaInicio || undefined}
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

        {/* Filtro por proveedor */}
        <div className="relative flex items-center">
          <StorefrontIcon
            className="pointer-events-none absolute left-2.5 size-3.5 text-muted-foreground"
            weight="duotone"
          />
          <select
            value={filtros.proveedorId}
            onChange={(e) => onProveedorChange(e.target.value)}
            aria-label="Filtrar por proveedor"
            className="h-8 rounded-lg border border-border/70 bg-background pl-8 pr-2.5 text-xs font-medium text-foreground transition-colors hover:bg-muted/30 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring cursor-pointer max-w-[220px]"
          >
            <option value="todos">Todos los proveedores</option>
            {proveedoresOpciones.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>
        </div>

        {/* Filtro por tipo / método de pago */}
        <div className="relative flex items-center">
          <MoneyIcon
            className="pointer-events-none absolute left-2.5 size-3.5 text-muted-foreground"
            weight="duotone"
          />
          <select
            value={filtros.metodoPago}
            onChange={(e) =>
              onMetodoPagoChange(e.target.value as FiltroMetodoAnalisis)
            }
            aria-label="Filtrar por tipo de pago"
            className="h-8 rounded-lg border border-border/70 bg-background pl-8 pr-2.5 text-xs font-medium text-foreground transition-colors hover:bg-muted/30 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring cursor-pointer"
          >
            <option value="todos">Todos los tipos de pago</option>
            <option value="efectivo">Efectivo</option>
            <option value="transferencia">Transferencia bancaria</option>
          </select>
        </div>

        {/* Filtro por estado de liquidación */}
        <div className="relative flex items-center">
          <CheckCircleIcon
            className="pointer-events-none absolute left-2.5 size-3.5 text-muted-foreground"
            weight="duotone"
          />
          <select
            value={filtros.estadoPago}
            onChange={(e) =>
              onEstadoPagoChange(e.target.value as FiltroEstadoAnalisis)
            }
            aria-label="Filtrar por estado de pago"
            className="h-8 rounded-lg border border-border/70 bg-background pl-8 pr-2.5 text-xs font-medium text-foreground transition-colors hover:bg-muted/30 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring cursor-pointer"
          >
            <option value="todos">Todos los estados</option>
            <option value="pagado">Pagados (liquidados)</option>
            <option value="pendiente">Pendientes de pago</option>
          </select>
        </div>
      </div>

      {rangoFechasInvalido && (
        <div className="flex items-center gap-2 rounded-lg border border-destructive/30 bg-destructive/5 px-3 py-2 text-xs font-medium text-destructive">
          <WarningCircleIcon className="size-4 shrink-0" weight="fill" />
          <span>
            La fecha inicial no puede ser posterior a la fecha final. Ajusta el
            rango para actualizar los indicadores y gráficas.
          </span>
        </div>
      )}
    </div>
  );
}
