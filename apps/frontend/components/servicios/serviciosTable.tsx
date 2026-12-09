"use client";

import {
  WrenchIcon,
  PencilSimpleIcon,
  ProhibitIcon,
  CheckIcon,
  StorefrontIcon,
  CalendarBlankIcon,
  BellRingingIcon,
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
  FRECUENCIA_PAGO_LABELS,
  type Servicio,
} from "@/types/servicio";
import {
  evaluarVencimiento,
  formatearFechaServicio,
  formatearMonedaServicio,
} from "./serviciosUtils";

interface ServiciosTableProps {
  servicios: Servicio[];
  filtrosActivos?: boolean;
  cambiandoEstadoId?: string | null;
  onEditar: (servicio: Servicio) => void;
  onCambiarEstado: (servicio: Servicio) => void;
}

export function ServiciosTable({
  servicios,
  filtrosActivos = false,
  cambiandoEstadoId = null,
  onEditar,
  onCambiarEstado,
}: ServiciosTableProps) {
  if (servicios.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-border/80 p-12 text-center bg-card/50">
        <div className="flex size-14 items-center justify-center rounded-full bg-primary/10 text-primary ring-1 ring-primary/20">
          <WrenchIcon className="size-7" weight="duotone" />
        </div>
        <h3 className="mt-4 text-base font-semibold text-foreground">
          {filtrosActivos
            ? "No se encontraron servicios"
            : "Aún no hay servicios registrados"}
        </h3>
        <p className="mt-1.5 max-w-sm text-sm text-muted-foreground">
          {filtrosActivos
            ? "Intenta ajustar los términos de búsqueda o cambiar los filtros seleccionados para visualizar resultados."
            : "Registra servicios recurrentes o periódicos como luz, agua, internet, renta o mantenimiento para llevar su control."}
        </p>
      </div>
    );
  }

  return (
    <div className="overflow-hidden rounded-xl border border-border/60 bg-card shadow-xs w-full max-w-full">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead className="min-w-[240px]">Servicio</TableHead>
            <TableHead className="w-[180px]">Proveedor</TableHead>
            <TableHead className="w-[140px]">Importe</TableHead>
            <TableHead className="w-[140px]">Frecuencia</TableHead>
            <TableHead className="w-[190px]">Próximo vencimiento</TableHead>
            <TableHead className="w-[115px]">Estado</TableHead>
            <TableHead className="w-[110px] text-right">Acciones</TableHead>
          </TableRow>
        </TableHeader>

        <TableBody>
          {servicios.map((servicio) => {
            const actualizandoEstado = cambiandoEstadoId === servicio.id;
            const tieneMonto =
              servicio.amount !== null && servicio.amount !== undefined;
            const vencimiento = evaluarVencimiento(
              servicio.nextDueDate,
              servicio.isActive,
            );

            return (
              <TableRow key={servicio.id} className="group">
                <TableCell className="whitespace-normal">
                  <div className="flex items-start gap-3">
                    <Avatar className="size-9 shrink-0 mt-0.5">
                      <AvatarFallback className="bg-primary/10 text-xs font-semibold text-primary">
                        {servicio.name.charAt(0).toUpperCase()}
                      </AvatarFallback>
                    </Avatar>
                    <div className="flex flex-col gap-0.5 min-w-0 max-w-[280px]">
                      <button
                        type="button"
                        onClick={() => onEditar(servicio)}
                        className="truncate text-left text-sm font-semibold text-foreground hover:text-primary transition-colors cursor-pointer"
                        title={servicio.name}
                      >
                        {servicio.name}
                      </button>

                      {servicio.description ? (
                        <p
                          className="line-clamp-1 text-xs text-muted-foreground"
                          title={servicio.description}
                        >
                          {servicio.description}
                        </p>
                      ) : (
                        <span className="text-[11px] text-muted-foreground/60 italic">
                          Sin descripción
                        </span>
                      )}

                      {servicio.reminderEnabled && (
                        <span className="mt-0.5 inline-flex items-center gap-1 text-[11px] font-medium text-sky-700 dark:text-sky-400">
                          <BellRingingIcon
                            className="size-3 shrink-0"
                            weight="duotone"
                          />
                          <span>
                            Recordatorio{" "}
                            {servicio.reminderDaysBefore ?? 1}{" "}
                            {servicio.reminderDaysBefore === 1 ? "día" : "días"}{" "}
                            antes
                          </span>
                        </span>
                      )}
                    </div>
                  </div>
                </TableCell>

                <TableCell>
                  {servicio.supplierName ? (
                    <div className="inline-flex items-center gap-1.5 text-xs font-medium text-foreground max-w-[170px]">
                      <StorefrontIcon
                        className="size-3.5 shrink-0 text-muted-foreground"
                        weight="duotone"
                      />
                      <span className="truncate" title={servicio.supplierName}>
                        {servicio.supplierName}
                      </span>
                    </div>
                  ) : (
                    <span className="text-xs text-muted-foreground/60 italic">
                      Sin proveedor
                    </span>
                  )}
                </TableCell>

                <TableCell>
                  <span
                    className={
                      tieneMonto
                        ? "text-sm font-semibold text-foreground whitespace-nowrap"
                        : "text-xs text-muted-foreground/70 italic whitespace-nowrap"
                    }
                  >
                    {formatearMonedaServicio(servicio.amount)}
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
                      {FRECUENCIA_PAGO_LABELS[servicio.paymentFrequency] ??
                        servicio.paymentFrequency}
                    </span>
                  </Badge>
                </TableCell>

                <TableCell>
                  {servicio.nextDueDate ? (
                    <div className="flex flex-col gap-0.5">
                      <div className="flex items-center gap-1.5 text-xs font-medium text-foreground">
                        <CalendarBlankIcon
                          className="size-3.5 shrink-0 text-muted-foreground"
                          weight="duotone"
                        />
                        <span>
                          {formatearFechaServicio(servicio.nextDueDate)}
                        </span>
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
                  ) : (
                    <span className="text-xs text-muted-foreground/60 italic">
                      Sin fecha definida
                    </span>
                  )}
                </TableCell>

                <TableCell>
                  <Badge
                    variant={servicio.isActive ? "secondary" : "destructive"}
                    className={
                      servicio.isActive
                        ? "bg-emerald-100 text-emerald-700 hover:bg-emerald-100 dark:bg-emerald-950/50 dark:text-emerald-400"
                        : ""
                    }
                  >
                    <span
                      className={`size-1.5 rounded-full ${
                        servicio.isActive ? "bg-emerald-600" : "bg-current"
                      }`}
                    />
                    {servicio.isActive ? "Activo" : "Inactivo"}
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
                      onClick={() => onEditar(servicio)}
                      title="Editar servicio"
                      aria-label="Editar servicio"
                    >
                      <PencilSimpleIcon className="size-4" />
                    </Button>

                    {servicio.isActive ? (
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        disabled={actualizandoEstado}
                        className="size-8 p-0 text-destructive/80 hover:text-destructive hover:bg-destructive/10"
                        onClick={() => onCambiarEstado(servicio)}
                        title="Desactivar servicio"
                        aria-label="Desactivar servicio"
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
                        onClick={() => onCambiarEstado(servicio)}
                        title="Activar servicio"
                        aria-label="Activar servicio"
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
