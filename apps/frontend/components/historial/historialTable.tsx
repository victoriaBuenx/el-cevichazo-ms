"use client";

import {
  EyeIcon,
  BankIcon,
  MoneyIcon,
  PaperclipIcon,
  ReceiptIcon,
  WrenchIcon,
  ArrowsCounterClockwiseIcon,
  ClockCounterClockwiseIcon,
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
  TIPO_GASTO_LABELS,
  type RegistroHistorial,
  type TipoGastoHistorial,
} from "@/types/historial";
import {
  contarComprobantes,
  formatearFechaCorta,
  formatearMonedaHistorial,
} from "./historialUtils";

interface HistorialTableProps {
  registros: RegistroHistorial[];
  filtrosActivos: boolean;
  onVerDetalle: (registro: RegistroHistorial) => void;
  onLimpiarFiltros: () => void;
}

function TipoGastoBadge({ tipo }: { tipo: TipoGastoHistorial }) {
  if (tipo === "ticket") {
    return (
      <Badge
        variant="secondary"
        className="gap-1 py-0.5 px-2 text-[11px] font-medium bg-emerald-100 text-emerald-700 hover:bg-emerald-100 dark:bg-emerald-950/50 dark:text-emerald-400"
      >
        <ReceiptIcon className="size-3 shrink-0" weight="duotone" />
        <span>{TIPO_GASTO_LABELS.ticket}</span>
      </Badge>
    );
  }

  if (tipo === "servicio") {
    return (
      <Badge
        variant="secondary"
        className="gap-1 py-0.5 px-2 text-[11px] font-medium bg-sky-100 text-sky-700 hover:bg-sky-100 dark:bg-sky-950/50 dark:text-sky-400"
      >
        <WrenchIcon className="size-3 shrink-0" weight="duotone" />
        <span>{TIPO_GASTO_LABELS.servicio}</span>
      </Badge>
    );
  }

  return (
    <Badge
      variant="secondary"
      className="gap-1 py-0.5 px-2 text-[11px] font-medium bg-amber-100 text-amber-800 hover:bg-amber-100 dark:bg-amber-950/50 dark:text-amber-400"
    >
      <ArrowsCounterClockwiseIcon className="size-3 shrink-0" weight="duotone" />
      <span>{TIPO_GASTO_LABELS.recurrente}</span>
    </Badge>
  );
}

export function HistorialTable({
  registros,
  filtrosActivos,
  onVerDetalle,
  onLimpiarFiltros,
}: HistorialTableProps) {
  if (registros.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-border/80 p-12 text-center bg-card/50">
        <div className="flex size-14 items-center justify-center rounded-full bg-primary/10 text-primary ring-1 ring-primary/20">
          <ClockCounterClockwiseIcon className="size-7" weight="duotone" />
        </div>
        <h3 className="mt-4 text-base font-semibold text-foreground">
          {filtrosActivos
            ? "No se encontraron gastos con los filtros aplicados"
            : "Aún no hay gastos registrados en el historial"}
        </h3>
        <p className="mt-1.5 max-w-sm text-sm text-muted-foreground">
          {filtrosActivos
            ? "Intenta ajustar el rango de fechas, el proveedor o el tipo de gasto para consultar otros registros."
            : "Cuando se registren tickets, servicios o gastos recurrentes en el sistema, aparecerán aquí para consulta histórica."}
        </p>
        {filtrosActivos && (
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={onLimpiarFiltros}
            className="mt-4"
          >
            Limpiar filtros
          </Button>
        )}
      </div>
    );
  }

  return (
    <div className="overflow-hidden rounded-xl border border-border/60 bg-card shadow-xs w-full max-w-full">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead className="w-[125px] px-3">Fecha</TableHead>
            <TableHead className="w-[180px] px-3">Proveedor</TableHead>
            <TableHead className="w-[140px] px-3">Tipo de gasto</TableHead>
            <TableHead className="min-w-[200px] px-3">
              Descripción / Concepto
            </TableHead>
            <TableHead className="w-[125px] px-3">Importe</TableHead>
            <TableHead className="w-[120px] px-3">Método de pago</TableHead>
            <TableHead className="w-[130px] px-3">Comprobantes</TableHead>
            <TableHead className="w-[80px] px-3 text-right">Detalle</TableHead>
          </TableRow>
        </TableHeader>

        <TableBody>
          {registros.map((r) => {
            const totalArchivos = contarComprobantes(r);
            const tieneTicket = Boolean(r.comprobanteUrl);
            const tieneTransferencia = Boolean(r.comprobanteTransferenciaUrl);
            const etiquetaComprobante =
              tieneTicket && tieneTransferencia
                ? "Ticket + SPEI"
                : tieneTicket
                  ? "Ver ticket"
                  : tieneTransferencia
                    ? "Ver SPEI"
                    : null;

            return (
              <TableRow key={r.id} className="group">
                <TableCell className="px-3 py-2.5">
                  <div className="flex flex-col gap-0.5">
                    <span className="text-xs font-semibold text-foreground whitespace-nowrap">
                      {formatearFechaCorta(r.fecha)}
                    </span>
                    {r.folio && (
                      <span className="text-[10px] font-mono text-muted-foreground">
                        #{r.folio}
                      </span>
                    )}
                  </div>
                </TableCell>

                <TableCell className="px-3 py-2.5">
                  {r.proveedorNombre ? (
                    <div className="flex items-center gap-2 max-w-[170px]">
                      <Avatar className="size-7 shrink-0">
                        <AvatarFallback className="bg-primary/10 text-[11px] font-semibold text-primary">
                          {r.proveedorNombre.charAt(0).toUpperCase()}
                        </AvatarFallback>
                      </Avatar>
                      <span
                        className="truncate text-xs font-semibold text-foreground"
                        title={r.proveedorNombre}
                      >
                        {r.proveedorNombre}
                      </span>
                    </div>
                  ) : (
                    <span className="text-xs text-muted-foreground/60 italic">
                      Sin proveedor
                    </span>
                  )}
                </TableCell>

                <TableCell className="px-3 py-2.5">
                  <TipoGastoBadge tipo={r.tipoGasto} />
                </TableCell>

                <TableCell className="px-3 py-2.5 whitespace-normal">
                  <div className="flex flex-col gap-0.5 min-w-0 max-w-[280px]">
                    <button
                      type="button"
                      onClick={() => onVerDetalle(r)}
                      className="truncate text-left text-xs font-semibold text-foreground hover:text-primary transition-colors cursor-pointer"
                      title={r.concepto}
                    >
                      {r.concepto}
                    </button>
                    {r.detalleSecundario && (
                      <span
                        className="text-[11px] text-muted-foreground line-clamp-1 italic"
                        title={r.detalleSecundario}
                      >
                        {r.detalleSecundario}
                      </span>
                    )}
                  </div>
                </TableCell>

                <TableCell className="px-3 py-2.5">
                  <span
                    className={
                      r.importe !== null
                        ? "text-xs font-bold tracking-tight text-foreground whitespace-nowrap"
                        : "text-xs text-muted-foreground/70 italic whitespace-nowrap"
                    }
                  >
                    {formatearMonedaHistorial(r.importe)}
                  </span>
                </TableCell>

                <TableCell className="px-3 py-2.5">
                  {r.metodoPago ? (
                    <Badge
                      variant="outline"
                      className="gap-1 py-0.5 px-2 text-[11px] font-medium border-border/80"
                    >
                      {r.metodoPago === "transferencia" ? (
                        <>
                          <BankIcon
                            className="size-3 text-primary shrink-0"
                            weight="duotone"
                          />
                          <span>Transf.</span>
                        </>
                      ) : (
                        <>
                          <MoneyIcon
                            className="size-3 text-emerald-600 shrink-0"
                            weight="duotone"
                          />
                          <span>Efectivo</span>
                        </>
                      )}
                    </Badge>
                  ) : (
                    <span className="text-xs text-muted-foreground/60 italic">
                      No aplica
                    </span>
                  )}
                </TableCell>

                <TableCell className="px-3 py-2.5">
                  {totalArchivos > 0 && etiquetaComprobante ? (
                    <button
                      type="button"
                      onClick={() => onVerDetalle(r)}
                      className="inline-flex items-center gap-1 rounded-md bg-primary/10 px-2 py-1 text-[11px] font-semibold text-primary hover:bg-primary/15 transition-colors cursor-pointer"
                      title="Consultar comprobantes adjuntos"
                    >
                      <PaperclipIcon
                        className="size-3 shrink-0"
                        weight="bold"
                      />
                      <span className="whitespace-nowrap">
                        {etiquetaComprobante}
                      </span>
                    </button>
                  ) : (
                    <span className="text-[11px] text-muted-foreground/60 italic">
                      Sin comprobante
                    </span>
                  )}
                </TableCell>

                <TableCell className="px-3 py-2.5 text-right">
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="size-8 p-0 text-muted-foreground hover:text-primary hover:bg-primary/10"
                    onClick={() => onVerDetalle(r)}
                    title="Ver detalle y comprobantes"
                    aria-label={`Ver detalle de ${r.concepto}`}
                  >
                    <EyeIcon className="size-4" />
                  </Button>
                </TableCell>
              </TableRow>
            );
          })}
        </TableBody>
      </Table>
    </div>
  );
}
