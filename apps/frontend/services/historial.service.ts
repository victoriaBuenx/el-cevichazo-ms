import "server-only";

import { cookies } from "next/headers";
import { API_URL } from "@/lib/api";
import {
  SIN_PROVEEDOR,
  type FiltrosHistorial,
  type RegistroHistorial,
  type TipoGastoHistorial,
} from "@/types/historial";
import type { FrecuenciaPago } from "@/types/servicio";
import type { EstadoPago, MetodoPago } from "@/types/ticket";

type RawExpenseHistoryItem = {
  id: string;
  sourceId: string;
  expenseType: number | string;
  date: string;
  dateLabel: string;
  supplierId?: string | null;
  supplierName?: string | null;
  concept: string;
  secondaryDetail?: string | null;
  associatedServiceName?: string | null;
  amount?: number | null;
  paymentMethod?: string | number | null;
  paymentStatus?: string | number | null;
  isActive?: boolean | null;
  paymentFrequency?: string | null;
  nextDueDate?: string | null;
  registeredBy?: string | null;
  voucherUrl?: string | null;
  voucherOriginalName?: string | null;
  transferVoucherUrl?: string | null;
  transferVoucherOriginalName?: string | null;
  createdAt: string;
};

const TIPO_GASTO_BACKEND: Record<TipoGastoHistorial, string> = {
  ticket: "Ticket",
  servicio: "Service",
  recurrente: "Recurring",
};

function mapTipoGasto(valor: number | string): TipoGastoHistorial {
  const v = String(valor).toLowerCase();
  if (v === "2" || v === "service") return "servicio";
  if (v === "3" || v === "recurring") return "recurrente";
  return "ticket";
}

function mapMetodoPago(valor: RawExpenseHistoryItem["paymentMethod"]): MetodoPago | null {
  if (valor === null || valor === undefined) return null;
  return valor === "efectivo" || valor === "Cash" || valor === 1
    ? "efectivo"
    : "transferencia";
}

function mapEstadoPago(valor: RawExpenseHistoryItem["paymentStatus"]): EstadoPago | null {
  if (valor === null || valor === undefined) return null;
  return valor === "pagado" || valor === "Paid" || valor === 2
    ? "pagado"
    : "pendiente";
}

function soloFecha(valor?: string | null): string {
  if (!valor) return "";
  return valor.split("T")[0] ?? "";
}

function mapRegistro(raw: RawExpenseHistoryItem): RegistroHistorial {
  const tipoGasto = mapTipoGasto(raw.expenseType);
  const esTicket = tipoGasto === "ticket";

  return {
    id: raw.id,
    origenId: raw.sourceId,
    tipoGasto,
    fecha: soloFecha(raw.date),
    etiquetaFecha: raw.dateLabel,
    proveedorId: raw.supplierId ?? null,
    proveedorNombre: raw.supplierName?.trim() ? raw.supplierName : null,
    concepto: raw.concept,
    detalleSecundario: raw.secondaryDetail ?? null,
    servicioAsociadoNombre: raw.associatedServiceName ?? null,
    importe:
      raw.amount !== null && raw.amount !== undefined ? Number(raw.amount) : null,
    metodoPago: mapMetodoPago(raw.paymentMethod),
    estadoPago: mapEstadoPago(raw.paymentStatus),
    isActive: raw.isActive ?? null,
    frecuencia: (raw.paymentFrequency as FrecuenciaPago | null) ?? null,
    proximoVencimiento: soloFecha(raw.nextDueDate) || null,
    folio: esTicket ? raw.sourceId.slice(0, 8).toUpperCase() : null,
    registradoPor: esTicket ? raw.registeredBy || "Caja general" : null,
    comprobanteUrl: raw.voucherUrl ?? null,
    comprobanteNombre: raw.voucherOriginalName ?? null,
    comprobanteTransferenciaUrl: raw.transferVoucherUrl ?? null,
    comprobanteTransferenciaNombre: raw.transferVoucherOriginalName ?? null,
    createdAt: raw.createdAt,
  };
}

function construirQuery(filtros: Partial<FiltrosHistorial>): string {
  const params = new URLSearchParams();

  if (filtros.fechaInicio) params.set("startDate", filtros.fechaInicio);
  if (filtros.fechaFin) params.set("endDate", filtros.fechaFin);

  if (filtros.proveedorId === SIN_PROVEEDOR) {
    params.set("withoutSupplier", "true");
  } else if (filtros.proveedorId && filtros.proveedorId !== "todos") {
    params.set("supplierId", filtros.proveedorId);
  }

  if (filtros.tipoGasto && filtros.tipoGasto !== "todos") {
    params.set("type", TIPO_GASTO_BACKEND[filtros.tipoGasto]);
  }

  const busqueda = filtros.busqueda?.trim();
  if (busqueda) params.set("search", busqueda);

  const qs = params.toString();
  return qs ? `?${qs}` : "";
}

export async function getHistorial(
  filtros: Partial<FiltrosHistorial> = {},
): Promise<RegistroHistorial[]> {
  const cookieStore = await cookies();
  const accessToken = cookieStore.get("access_token")?.value;

  if (!accessToken) {
    throw new Error("No hay una sesión autenticada.");
  }

  const response = await fetch(
    `${API_URL}/api/expense-history${construirQuery(filtros)}`,
    {
      method: "GET",
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
      cache: "no-store",
    },
  );

  if (response.status === 400) {
    const errorData = await response.json().catch(() => null);
    throw new Error(
      errorData?.message || "Los filtros del historial no son válidos.",
    );
  }

  if (!response.ok) {
    throw new Error(`Error al consultar el historial: ${response.status}`);
  }

  const data = (await response.json()) as RawExpenseHistoryItem[];
  return data.map(mapRegistro);
}
