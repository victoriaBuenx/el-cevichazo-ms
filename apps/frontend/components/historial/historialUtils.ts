import type { GastoRecurrente } from "@/types/gastoRecurrente";
import type { RegistroHistorial } from "@/types/historial";
import type { Proveedor } from "@/types/proveedor";
import type { Servicio } from "@/types/servicio";
import type { Ticket } from "@/types/ticket";

export function formatearMonedaHistorial(cantidad?: number | null): string {
  if (cantidad === undefined || cantidad === null) {
    return "Sin monto fijo";
  }

  return new Intl.NumberFormat("es-MX", {
    style: "currency",
    currency: "MXN",
    minimumFractionDigits: 2,
  }).format(cantidad);
}

export function normalizarSoloFecha(fechaStr?: string | null): string {
  if (!fechaStr) return "";
  return fechaStr.split("T")[0] ?? "";
}

export function formatearFechaCorta(fechaStr?: string | null): string {
  const soloFecha = normalizarSoloFecha(fechaStr);
  if (!soloFecha) return "Sin fecha";
  const fecha = new Date(`${soloFecha}T00:00:00`);
  if (Number.isNaN(fecha.getTime())) return soloFecha;

  return fecha.toLocaleDateString("es-MX", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

export function formatearFechaLarga(fechaStr?: string | null): string {
  const soloFecha = normalizarSoloFecha(fechaStr);
  if (!soloFecha) return "Sin fecha";
  const fecha = new Date(`${soloFecha}T00:00:00`);
  if (Number.isNaN(fecha.getTime())) return soloFecha;

  return fecha.toLocaleDateString("es-MX", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

export function contarComprobantes(registro: RegistroHistorial): number {
  let count = 0;
  if (registro.comprobanteUrl) count += 1;
  if (registro.comprobanteTransferenciaUrl) count += 1;
  return count;
}

export function esPdfArchivo(url: string, nombre?: string | null): boolean {
  const lowerUrl = url.toLowerCase();
  const lowerNombre = nombre?.toLowerCase() ?? "";
  return (
    lowerUrl.startsWith("data:application/pdf") ||
    lowerUrl.endsWith(".pdf") ||
    lowerNombre.endsWith(".pdf")
  );
}

export function abrirArchivoEnNuevaPestana(url: string): void {
  if (!url) return;

  if (url.startsWith("data:")) {
    try {
      const [header, base64Data] = url.split(",");
      if (!header || !base64Data) {
        window.open(url, "_blank", "noopener,noreferrer");
        return;
      }
      const mimeMatch = header.match(/data:([^;]+);/);
      const mimeType = mimeMatch?.[1] ?? "application/octet-stream";
      const binaryString = atob(base64Data);
      const bytes = new Uint8Array(binaryString.length);
      for (let i = 0; i < binaryString.length; i += 1) {
        bytes[i] = binaryString.charCodeAt(i);
      }
      const blob = new Blob([bytes], { type: mimeType });
      const blobUrl = URL.createObjectURL(blob);
      window.open(blobUrl, "_blank", "noopener,noreferrer");
      setTimeout(() => URL.revokeObjectURL(blobUrl), 60_000);
      return;
    } catch {
      window.open(url, "_blank", "noopener,noreferrer");
      return;
    }
  }

  window.open(url, "_blank", "noopener,noreferrer");
}

export function construirHistorial(
  tickets: Ticket[],
  servicios: Servicio[],
  gastosRecurrentes: GastoRecurrente[],
  proveedores: Proveedor[],
): RegistroHistorial[] {
  const mapaProveedores = new Map(proveedores.map((p) => [p.id, p.name]));

  const resolverProveedor = (
    supplierId?: string | null,
    supplierName?: string | null,
  ): string | null => {
    if (supplierName && supplierName.trim() !== "") return supplierName;
    if (supplierId && mapaProveedores.has(supplierId)) {
      return mapaProveedores.get(supplierId) ?? null;
    }
    return null;
  };

  const registrosTickets: RegistroHistorial[] = tickets.map((t) => ({
    id: `ticket-${t.id}`,
    origenId: t.id,
    tipoGasto: "ticket",
    fecha: normalizarSoloFecha(t.fecha) || normalizarSoloFecha(t.createdAt),
    etiquetaFecha: "Fecha del gasto",
    proveedorId: t.proveedorId || null,
    proveedorNombre: resolverProveedor(t.proveedorId, t.proveedorNombre),
    concepto: t.descripcion,
    detalleSecundario: t.observaciones ?? null,
    importe: Number.isFinite(t.importe) ? t.importe : 0,
    metodoPago: t.metodoPago,
    estadoPago: t.estadoPago,
    folio: t.folio,
    registradoPor: t.registradoPor || "Caja general",
    comprobanteUrl: t.comprobanteUrl ?? null,
    comprobanteNombre: t.comprobanteNombre ?? null,
    comprobanteTransferenciaUrl: t.comprobanteTransferenciaUrl ?? null,
    comprobanteTransferenciaNombre: t.comprobanteTransferenciaNombre ?? null,
    createdAt: t.createdAt,
  }));

  const registrosServicios: RegistroHistorial[] = servicios.map((s) => {
    const fechaVenc = normalizarSoloFecha(s.nextDueDate);
    const fechaCreacion = normalizarSoloFecha(s.createdAt);

    return {
      id: `servicio-${s.id}`,
      origenId: s.id,
      tipoGasto: "servicio",
      fecha: fechaVenc || fechaCreacion,
      etiquetaFecha: fechaVenc ? "Próximo vencimiento" : "Fecha de registro",
      proveedorId: s.supplierId ?? null,
      proveedorNombre: resolverProveedor(s.supplierId, s.supplierName),
      concepto: s.name,
      detalleSecundario: s.description ?? null,
      importe:
        s.amount !== null && s.amount !== undefined ? Number(s.amount) : null,
      metodoPago: null,
      isActive: s.isActive,
      frecuencia: s.paymentFrequency,
      proximoVencimiento: fechaVenc || null,
      createdAt: s.createdAt,
    };
  });

  const registrosRecurrentes: RegistroHistorial[] = gastosRecurrentes.map(
    (g) => {
      const fechaInicio = normalizarSoloFecha(g.startDate);
      const fechaVenc = normalizarSoloFecha(g.nextDueDate);

      return {
        id: `recurrente-${g.id}`,
        origenId: g.id,
        tipoGasto: "recurrente",
        fecha: fechaInicio || fechaVenc || normalizarSoloFecha(g.createdAt),
        etiquetaFecha: fechaInicio ? "Fecha de inicio" : "Próximo vencimiento",
        proveedorId: g.supplierId ?? null,
        proveedorNombre: resolverProveedor(g.supplierId, g.supplierName),
        concepto: g.name,
        detalleSecundario: g.serviceName
          ? `Servicio: ${g.serviceName}`
          : null,
        servicioAsociadoNombre: g.serviceName ?? null,
        importe: Number.isFinite(g.estimatedAmount)
          ? Number(g.estimatedAmount)
          : 0,
        metodoPago: null,
        isActive: g.isActive,
        frecuencia: g.paymentFrequency,
        proximoVencimiento: fechaVenc || null,
        createdAt: g.createdAt,
      };
    },
  );

  return [
    ...registrosTickets,
    ...registrosServicios,
    ...registrosRecurrentes,
  ].sort((a, b) => {
    const cmpFecha = (b.fecha || "").localeCompare(a.fecha || "");
    if (cmpFecha !== 0) return cmpFecha;
    return (b.createdAt || "").localeCompare(a.createdAt || "");
  });
}
