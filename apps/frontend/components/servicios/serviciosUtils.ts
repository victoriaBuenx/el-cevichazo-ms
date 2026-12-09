export function formatearMonedaServicio(cantidad?: number | null): string {
  if (cantidad === undefined || cantidad === null) {
    return "Sin monto fijo";
  }

  return new Intl.NumberFormat("es-MX", {
    style: "currency",
    currency: "MXN",
    minimumFractionDigits: 2,
  }).format(cantidad);
}

export function parsearFechaLocal(fechaStr?: string | null): Date | null {
  if (!fechaStr) return null;
  const soloFecha = fechaStr.split("T")[0];
  const fecha = new Date(`${soloFecha}T00:00:00`);
  return Number.isNaN(fecha.getTime()) ? null : fecha;
}

export function formatearFechaServicio(fechaStr?: string | null): string {
  const fecha = parsearFechaLocal(fechaStr);
  if (!fecha) return "Sin fecha";

  return fecha.toLocaleDateString("es-MX", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

export type EstadoVencimiento =
  | "sin_fecha"
  | "inactivo"
  | "vencido"
  | "proximo"
  | "al_dia";

export function evaluarVencimiento(
  fechaStr?: string | null,
  isActive = true,
): { estado: EstadoVencimiento; diasRestantes: number | null } {
  const fecha = parsearFechaLocal(fechaStr);
  if (!fecha) {
    return { estado: "sin_fecha", diasRestantes: null };
  }

  if (!isActive) {
    return { estado: "inactivo", diasRestantes: null };
  }

  const hoy = new Date();
  hoy.setHours(0, 0, 0, 0);

  const diffMs = fecha.getTime() - hoy.getTime();
  const diasRestantes = Math.round(diffMs / (1000 * 60 * 60 * 24));

  if (diasRestantes < 0) {
    return { estado: "vencido", diasRestantes };
  }

  if (diasRestantes <= 7) {
    return { estado: "proximo", diasRestantes };
  }

  return { estado: "al_dia", diasRestantes };
}
