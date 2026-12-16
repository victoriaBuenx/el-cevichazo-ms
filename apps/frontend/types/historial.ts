import type { EstadoPago, MetodoPago } from "@/types/ticket";
import type { FrecuenciaPago } from "@/types/servicio";

export type TipoGastoHistorial = "ticket" | "servicio" | "recurrente";

export const TIPO_GASTO_LABELS: Record<TipoGastoHistorial, string> = {
  ticket: "Ticket",
  servicio: "Servicio",
  recurrente: "Gasto recurrente",
};

export type RegistroHistorial = {
  id: string;
  origenId: string;
  tipoGasto: TipoGastoHistorial;
  fecha: string; // YYYY-MM-DD
  etiquetaFecha: string;
  proveedorId: string | null;
  proveedorNombre: string | null;
  concepto: string;
  detalleSecundario?: string | null;
  servicioAsociadoNombre?: string | null;
  importe: number | null;
  metodoPago: MetodoPago | null;
  estadoPago?: EstadoPago | null;
  isActive?: boolean | null;
  frecuencia?: FrecuenciaPago | null;
  proximoVencimiento?: string | null;
  folio?: string | null;
  registradoPor?: string | null;
  comprobanteUrl?: string | null;
  comprobanteNombre?: string | null;
  comprobanteTransferenciaUrl?: string | null;
  comprobanteTransferenciaNombre?: string | null;
  createdAt: string;
};
