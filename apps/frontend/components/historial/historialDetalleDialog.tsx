"use client";

import {
  ReceiptIcon,
  BankIcon,
  MoneyIcon,
  CalendarBlankIcon,
  UserIcon,
  ArrowSquareOutIcon,
  DownloadSimpleIcon,
  FilePdfIcon,
  WrenchIcon,
  ArrowsClockwiseIcon,
  ArrowsCounterClockwiseIcon,
  StorefrontIcon,
  InfoIcon,
} from "@phosphor-icons/react";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import {
  TIPO_GASTO_LABELS,
  type RegistroHistorial,
} from "@/types/historial";
import { FRECUENCIA_PAGO_LABELS } from "@/types/servicio";
import {
  abrirArchivoEnNuevaPestana,
  esPdfArchivo,
  formatearFechaLarga,
  formatearMonedaHistorial,
} from "./historialUtils";

interface HistorialDetalleDialogProps {
  abierto: boolean;
  onAbiertoChange: (abierto: boolean) => void;
  registro: RegistroHistorial | null;
}

interface ComprobanteCardProps {
  titulo: string;
  icono: React.ReactNode;
  url?: string | null;
  nombre?: string | null;
  nombrePorDefecto: string;
  textoVacio: string;
  destacadoVerde?: boolean;
}

function ComprobantePreviewCard({
  titulo,
  icono,
  url,
  nombre,
  nombrePorDefecto,
  textoVacio,
  destacadoVerde = false,
}: ComprobanteCardProps) {
  const esPdf = url ? esPdfArchivo(url, nombre) : false;
  const nombreArchivo = nombre || nombrePorDefecto;

  return (
    <div className="flex flex-col gap-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
          {icono}
          {titulo}
        </span>

        {url && (
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => abrirArchivoEnNuevaPestana(url)}
              className="inline-flex items-center gap-1 text-xs text-primary hover:underline font-medium cursor-pointer"
            >
              <ArrowSquareOutIcon className="size-3.5" />
              Abrir archivo
            </button>
            <a
              href={url}
              download={nombreArchivo}
              className="inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground font-medium"
            >
              <DownloadSimpleIcon className="size-3.5" />
              Descargar
            </a>
          </div>
        )}
      </div>

      {url ? (
        <div
          className={
            destacadoVerde
              ? "overflow-hidden rounded-lg border border-emerald-200 bg-emerald-50/20 dark:border-emerald-950/50"
              : "overflow-hidden rounded-lg border border-border/80 bg-muted/30"
          }
        >
          {esPdf ? (
            <div className="flex flex-col items-center justify-center gap-2 p-6 bg-muted/20 text-center">
              <div className="flex size-12 items-center justify-center rounded-full bg-destructive/10 text-destructive">
                <FilePdfIcon className="size-6" weight="duotone" />
              </div>
              <p className="text-xs font-medium text-foreground truncate max-w-full">
                {nombreArchivo}
              </p>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => abrirArchivoEnNuevaPestana(url)}
                className="mt-1 gap-1.5 text-xs"
              >
                <ArrowSquareOutIcon className="size-3.5" />
                Visualizar PDF
              </Button>
            </div>
          ) : (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={url}
              alt={titulo}
              className="w-full max-h-64 object-contain bg-black/5 dark:bg-black/20"
            />
          )}
          <div className="p-2.5 bg-background border-t border-border flex items-center justify-between text-xs text-muted-foreground">
            <span className="truncate max-w-[300px]" title={nombreArchivo}>
              {nombreArchivo}
            </span>
            <span className="text-[11px] shrink-0">
              {esPdf ? "Documento PDF" : "Imagen adjunta"}
            </span>
          </div>
        </div>
      ) : (
        <div className="flex flex-col items-center justify-center rounded-lg border border-dashed border-border/80 p-5 text-center bg-muted/10">
          <ReceiptIcon className="size-7 text-muted-foreground/50 mb-1" />
          <span className="text-xs text-muted-foreground">{textoVacio}</span>
        </div>
      )}
    </div>
  );
}

export function HistorialDetalleDialog({
  abierto,
  onAbiertoChange,
  registro,
}: HistorialDetalleDialogProps) {
  if (!registro) return null;

  const esTicket = registro.tipoGasto === "ticket";
  const esTransferencia = registro.metodoPago === "transferencia";
  const inicialAvatar = (registro.proveedorNombre || registro.concepto)
    .charAt(0)
    .toUpperCase();

  return (
    <Dialog open={abierto} onOpenChange={onAbiertoChange}>
      <DialogContent className="sm:max-w-xl p-0 gap-0 overflow-hidden max-h-[92vh] flex flex-col">
        <div className="bg-gradient-to-br from-primary/10 via-primary/5 to-transparent px-6 pt-6 pb-5 shrink-0">
          <div className="flex items-start justify-between gap-4">
            <div className="flex items-start gap-3 min-w-0">
              <Avatar className="size-11 shrink-0">
                <AvatarFallback className="bg-primary/20 text-base font-bold text-primary">
                  {inicialAvatar}
                </AvatarFallback>
              </Avatar>

              <div className="flex flex-col gap-1 min-w-0">
                <DialogHeader className="gap-0.5 text-left">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <Badge
                      variant="outline"
                      className="gap-1 py-0.5 px-2 text-[11px] font-medium bg-background/80"
                    >
                      {registro.tipoGasto === "ticket" && (
                        <ReceiptIcon className="size-3 text-emerald-600" weight="duotone" />
                      )}
                      {registro.tipoGasto === "servicio" && (
                        <WrenchIcon className="size-3 text-sky-600" weight="duotone" />
                      )}
                      {registro.tipoGasto === "recurrente" && (
                        <ArrowsCounterClockwiseIcon className="size-3 text-amber-600" weight="duotone" />
                      )}
                      {TIPO_GASTO_LABELS[registro.tipoGasto]}
                    </Badge>

                    {esTicket && registro.estadoPago && (
                      <Badge
                        variant={
                          registro.estadoPago === "pagado"
                            ? "secondary"
                            : "destructive"
                        }
                        className={
                          registro.estadoPago === "pagado"
                            ? "bg-emerald-100 text-emerald-700 hover:bg-emerald-100 dark:bg-emerald-950/50 dark:text-emerald-400 gap-1"
                            : "bg-amber-100 text-amber-700 hover:bg-amber-100 dark:bg-amber-950/50 dark:text-amber-400 border-amber-200 gap-1"
                        }
                      >
                        <span
                          className={`size-1.5 rounded-full ${
                            registro.estadoPago === "pagado"
                              ? "bg-emerald-600"
                              : "bg-amber-600"
                          }`}
                        />
                        {registro.estadoPago === "pagado"
                          ? "Pagado"
                          : "Pendiente"}
                      </Badge>
                    )}

                    {!esTicket &&
                      registro.isActive !== null &&
                      registro.isActive !== undefined && (
                        <Badge
                          variant={
                            registro.isActive ? "secondary" : "destructive"
                          }
                          className={
                            registro.isActive
                              ? "bg-emerald-100 text-emerald-700 hover:bg-emerald-100 dark:bg-emerald-950/50 dark:text-emerald-400 gap-1"
                              : "gap-1"
                          }
                        >
                          <span
                            className={`size-1.5 rounded-full ${
                              registro.isActive
                                ? "bg-emerald-600"
                                : "bg-current"
                            }`}
                          />
                          {registro.isActive ? "Activo" : "Inactivo"}
                        </Badge>
                      )}
                  </div>

                  <DialogTitle className="font-bold text-base leading-snug text-foreground mt-1 truncate">
                    {registro.proveedorNombre || registro.concepto}
                  </DialogTitle>
                  {registro.folio && (
                    <span className="text-xs font-mono text-muted-foreground">
                      Folio #{registro.folio}
                    </span>
                  )}
                </DialogHeader>
              </div>
            </div>

            <div className="text-right shrink-0">
              <span className="text-[11px] uppercase tracking-wider text-muted-foreground block">
                {esTicket ? "Importe Total" : "Importe Estimado"}
              </span>
              <span className="text-xl font-bold text-foreground whitespace-nowrap">
                {formatearMonedaHistorial(registro.importe)}
              </span>
            </div>
          </div>
        </div>

        <div className="px-6 py-5 flex-1 overflow-y-auto flex flex-col gap-5">
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 rounded-lg border border-border/70 bg-muted/20 p-3.5">
            <div className="flex flex-col gap-0.5">
              <span className="text-[11px] text-muted-foreground flex items-center gap-1">
                <CalendarBlankIcon className="size-3.5" />
                {registro.etiquetaFecha}
              </span>
              <span className="text-xs font-semibold text-foreground">
                {formatearFechaLarga(registro.fecha)}
              </span>
            </div>

            {esTicket ? (
              <>
                <div className="flex flex-col gap-0.5">
                  <span className="text-[11px] text-muted-foreground flex items-center gap-1">
                    {esTransferencia ? (
                      <BankIcon className="size-3.5 text-primary" />
                    ) : (
                      <MoneyIcon className="size-3.5 text-emerald-600" />
                    )}
                    Método
                  </span>
                  <span className="text-xs font-semibold text-foreground capitalize">
                    {registro.metodoPago}
                  </span>
                </div>

                <div className="flex flex-col gap-0.5 sm:col-span-2">
                  <span className="text-[11px] text-muted-foreground flex items-center gap-1">
                    <UserIcon className="size-3.5" />
                    Registrado por
                  </span>
                  <span className="text-xs font-semibold text-foreground truncate">
                    {registro.registradoPor || "Caja general"}
                  </span>
                </div>
              </>
            ) : (
              <>
                <div className="flex flex-col gap-0.5">
                  <span className="text-[11px] text-muted-foreground flex items-center gap-1">
                    <ArrowsClockwiseIcon className="size-3.5 text-primary" />
                    Frecuencia
                  </span>
                  <span className="text-xs font-semibold text-foreground">
                    {registro.frecuencia
                      ? FRECUENCIA_PAGO_LABELS[registro.frecuencia] ??
                        registro.frecuencia
                      : "No especificada"}
                  </span>
                </div>

                <div className="flex flex-col gap-0.5 sm:col-span-2">
                  <span className="text-[11px] text-muted-foreground flex items-center gap-1">
                    <StorefrontIcon className="size-3.5" />
                    Proveedor
                  </span>
                  <span className="text-xs font-semibold text-foreground truncate">
                    {registro.proveedorNombre || "Sin proveedor asociado"}
                  </span>
                </div>
              </>
            )}
          </div>

          <div className="flex flex-col gap-1.5">
            <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Concepto / Descripción
            </span>
            <p className="text-sm text-foreground bg-muted/10 p-3 rounded-lg border border-border/50">
              {registro.concepto}
            </p>
          </div>

          {registro.detalleSecundario && (
            <div className="flex flex-col gap-1.5">
              <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                {esTicket ? "Observaciones y Notas" : "Detalles adicionales"}
              </span>
              <p className="text-xs text-muted-foreground bg-muted/10 p-3 rounded-lg border border-border/50 leading-relaxed italic">
                {registro.detalleSecundario}
              </p>
            </div>
          )}

          {!esTicket && registro.proximoVencimiento && (
            <div className="flex items-center justify-between rounded-lg border border-border/60 bg-muted/10 px-3.5 py-2.5 text-xs">
              <span className="text-muted-foreground flex items-center gap-1.5">
                <CalendarBlankIcon className="size-3.5" />
                Próximo vencimiento programado
              </span>
              <span className="font-semibold text-foreground">
                {formatearFechaLarga(registro.proximoVencimiento)}
              </span>
            </div>
          )}

          <Separator />

          {esTicket ||
          registro.comprobanteUrl ||
          registro.comprobanteTransferenciaUrl ? (
            <div className="flex flex-col gap-4">
              <ComprobantePreviewCard
                titulo="Comprobante de pago / ticket"
                icono={
                  <ReceiptIcon className="size-4 text-primary" weight="duotone" />
                }
                url={registro.comprobanteUrl}
                nombre={registro.comprobanteNombre}
                nombrePorDefecto="comprobante_ticket"
                textoVacio="No se adjuntó comprobante de pago para este registro."
              />

              {(esTransferencia || registro.comprobanteTransferenciaUrl) && (
                <ComprobantePreviewCard
                  titulo="Comprobante de transferencia SPEI"
                  icono={
                    <BankIcon
                      className="size-4 text-emerald-600"
                      weight="duotone"
                    />
                  }
                  url={registro.comprobanteTransferenciaUrl}
                  nombre={registro.comprobanteTransferenciaNombre}
                  nombrePorDefecto="comprobante_transferencia"
                  textoVacio={
                    registro.estadoPago === "pagado"
                      ? "Transferencia liquidada sin comprobante SPEI adjunto."
                      : "Sin comprobante de transferencia (pago aún pendiente)."
                  }
                  destacadoVerde
                />
              )}
            </div>
          ) : (
            <div className="flex items-start gap-2.5 rounded-lg border border-dashed border-border/80 bg-muted/10 p-4 text-xs text-muted-foreground">
              <InfoIcon
                className="size-4 shrink-0 text-muted-foreground mt-0.5"
                weight="duotone"
              />
              <span>
                Este registro corresponde a un{" "}
                <strong>{TIPO_GASTO_LABELS[registro.tipoGasto].toLowerCase()}</strong>{" "}
                y no cuenta con comprobantes de pago adjuntos. Los comprobantes
                de pago y transferencia se asocian a los registros de tipo
                Ticket.
              </span>
            </div>
          )}
        </div>

        <Separator />

        <DialogFooter className="px-6 py-4 bg-muted/30 shrink-0">
          <Button
            type="button"
            variant="outline"
            onClick={() => onAbiertoChange(false)}
          >
            Cerrar
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
