"use client";

import {
  RepeatIcon,
  PencilSimpleIcon,
  ProhibitIcon,
  CheckIcon,
  StorefrontIcon,
  WrenchIcon,
  CalendarBlankIcon,
  ArrowsClockwiseIcon,
  SpinnerGapIcon,
} from "@phosphor-icons/react";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import {
  evaluarVencimiento,
  formatearFechaServicio,
  formatearMonedaServicio,
} from "@/components/servicios/serviciosUtils";
import type { GastoRecurrente } from "@/types/gastoRecurrente";
import { FRECUENCIA_PAGO_LABELS } from "@/types/servicio";

interface GastosRecurrentesTableProps {
  gastos: GastoRecurrente[];
  filtrosActivos?: boolean;
  cambiandoEstadoId?: string | null;
  onEditar: (gasto: GastoRecurrente) => void;
  onCambiarEstado: (gasto: GastoRecurrente) => void;
}

export function GastosRecurrentesTable({
  gastos,
  filtrosActivos = false,
  cambiandoEstadoId = null,
  onEditar,
  onCambiarEstado,
}: GastosRecurrentesTableProps) {
  if (gastos.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-border/80 p-12 text-center bg-card/50">
        <div className="flex size-14 items-center justify-center rounded-full bg-primary/10 text-primary ring-1 ring-primary/20">
          <RepeatIcon className="size-7" weight="duotone" />
        </div>
        <h3 className="mt-4 text-base font-semibold text-foreground">
          {filtrosActivos
            ? "No se encontraron gastos recurrentes"
            : "Aún no hay gastos recurrentes registrados"}
        </h3>
        <p className="mt-1.5 max-w-sm text-sm text-muted-foreground">
          {filtrosActivos
            ? "Intenta ajustar los términos de búsqueda o cambiar los filtros seleccionados para visualizar resultados."
            : "Programa gastos periódicos como renta, nómina, suscripciones o mantenimiento para anticipar sus vencimientos."}
        </p>
      </div>
    );
  }

  return (
    <div className="overflow-hidden rounded-xl border border-border/60 bg-card shadow-xs w-full max-w-full">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead className="min-w-[220px]">Gasto</TableHead>
            <TableHead className="w-[190px]">Asociado a</TableHead>
            <TableHead className="w-[140px]">Importe</TableHead>
            <TableHead className="w-[140px]">Frecuencia</TableHead>
            <TableHead className="w-[190px]">Próximo vencimiento</TableHead>
            <TableHead className="w-[115px]">Estado</TableHead>
            <TableHead className="w-[110px] text-right">Acciones</TableHead>
          </TableRow>
        </TableHeader>

        <TableBody>
          {gastos.map((gasto) => {
            const actualizandoEstado = cambiandoEstadoId === gasto.id;
            const vencimiento = evaluarVencimiento(
              gasto.nextDueDate,
              gasto.isActive,
            );

            return (
              <TableRow key={gasto.id} className="group">
                <TableCell className="whitespace-normal">
                  <div className="flex items-start gap-3">
                    <Avatar className="size-9 shrink-0 mt-0.5">
                      <AvatarFallback className="bg-primary/10 text-xs font-semibold text-primary">
                        {gasto.name.charAt(0).toUpperCase()}
                      </AvatarFallback>
                    </Avatar>
                    <div className="flex flex-col gap-0.5 min-w-0 max-w-[260px]">
                      <button
                        type="button"
                        onClick={() => onEditar(gasto)}
                        className="truncate text-left text-sm font-semibold text-foreground hover:text-primary transition-colors cursor-pointer"
                        title={gasto.name}
                      >
                        {gasto.name}
                      </button>
                      <span className="text-xs text-muted-foreground">
                        Desde {formatearFechaServicio(gasto.startDate)}
                      </span>
                    </div>
                  </div>
                </TableCell>

                <TableCell>
                  {gasto.supplierName || gasto.serviceName ? (
                    <div className="flex flex-col gap-1 max-w-[180px]">
                      {gasto.supplierName && (
                        <div className="inline-flex items-center gap-1.5 text-xs font-medium text-foreground">
                          <StorefrontIcon
                            className="size-3.5 shrink-0 text-muted-foreground"
                            weight="duotone"
                          />
                          <span className="truncate" title={gasto.supplierName}>
                            {gasto.supplierName}
                          </span>
                        </div>
                      )}
                      {gasto.serviceName && (
                        <div className="inline-flex items-center gap-1.5 text-xs font-medium text-foreground">
                          <WrenchIcon
                            className="size-3.5 shrink-0 text-muted-foreground"
                            weight="duotone"
                          />
                          <span className="truncate" title={gasto.serviceName}>
                            {gasto.serviceName}
                          </span>
                        </div>
                      )}
                    </div>
                  ) : (
                    <span className="text-xs text-muted-foreground/60 italic">
                      Sin asociación
                    </span>
                  )}
                </TableCell>

                <TableCell>
                  <span className="text-sm font-semibold text-foreground whitespace-nowrap">
                    {formatearMonedaServicio(gasto.estimatedAmount)}
                  </span>
                </TableCell>

                <TableCell>
                  <Badge
                    variant="outline"
                    className="gap-1.5 py-0.5 px-2 text-xs font-medium border-border/80"
                  >
                    <ArrowsClockwiseIcon
                      className="size-3 text-primary shrink-0"
                      weight="duotone"
                    />
                    <span>
                      {FRECUENCIA_PAGO_LABELS[gasto.paymentFrequency] ??
                        gasto.paymentFrequency}
                    </span>
                  </Badge>
                </TableCell>

                <TableCell>
                  <div className="flex flex-col gap-0.5">
                    <div className="flex items-center gap-1.5 text-xs font-medium text-foreground">
                      <CalendarBlankIcon
                        className="size-3.5 shrink-0 text-muted-foreground"
                        weight="duotone"
                      />
                      <span>{formatearFechaServicio(gasto.nextDueDate)}</span>
                    </div>
                    {vencimiento.estado === "vencido" && (
                      <span className="text-[11px] font-medium text-destructive">
                        Vencido hace {Math.abs(vencimiento.diasRestantes ?? 0)}{" "}
                        {Math.abs(vencimiento.diasRestantes ?? 0) === 1
                          ? "día"
                          : "días"}
                      </span>
                    )}
                    {vencimiento.estado === "proximo" && (
                      <span className="text-[11px] font-medium text-amber-600 dark:text-amber-400">
                        {vencimiento.diasRestantes === 0
                          ? "Vence hoy"
                          : `Vence en ${vencimiento.diasRestantes} ${
                              vencimiento.diasRestantes === 1 ? "día" : "días"
                            }`}
                      </span>
                    )}
                  </div>
                </TableCell>

                <TableCell>
                  <Badge
                    variant={gasto.isActive ? "secondary" : "destructive"}
                    className={
                      gasto.isActive
                        ? "bg-emerald-100 text-emerald-700 hover:bg-emerald-100 dark:bg-emerald-950/50 dark:text-emerald-400"
                        : ""
                    }
                  >
                    <span
                      className={`size-1.5 rounded-full ${
                        gasto.isActive ? "bg-emerald-600" : "bg-current"
                      }`}
                    />
                    {gasto.isActive ? "Activo" : "Inactivo"}
                  </Badge>
                </TableCell>

                <TableCell className="text-right">
                  <div className="flex items-center justify-end gap-1">
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      disabled={actualizandoEstado}
                      className="size-8 p-0 text-muted-foreground hover:text-primary hover:bg-primary/10"
                      onClick={() => onEditar(gasto)}
                      title="Editar gasto recurrente"
                      aria-label="Editar gasto recurrente"
                    >
                      <PencilSimpleIcon className="size-4" />
                    </Button>

                    {gasto.isActive ? (
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        disabled={actualizandoEstado}
                        className="size-8 p-0 text-destructive/80 hover:text-destructive hover:bg-destructive/10"
                        onClick={() => onCambiarEstado(gasto)}
                        title="Desactivar gasto recurrente"
                        aria-label="Desactivar gasto recurrente"
                      >
                        {actualizandoEstado ? (
                          <SpinnerGapIcon className="size-4 animate-spin" />
                        ) : (
                          <ProhibitIcon className="size-4" />
                        )}
                      </Button>
                    ) : (
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        disabled={actualizandoEstado}
                        className="size-8 p-0 text-emerald-600 hover:text-emerald-700 hover:bg-emerald-100"
                        onClick={() => onCambiarEstado(gasto)}
                        title="Activar gasto recurrente"
                        aria-label="Activar gasto recurrente"
                      >
                        {actualizandoEstado ? (
                          <SpinnerGapIcon className="size-4 animate-spin" />
                        ) : (
                          <CheckIcon className="size-4" />
                        )}
                      </Button>
                    )}
                  </div>
                </TableCell>
              </TableRow>
            );
          })}
        </TableBody>
      </Table>
    </div>
  );
}
