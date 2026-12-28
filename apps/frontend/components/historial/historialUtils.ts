import {
  FILTROS_HISTORIAL_VACIOS,
  type FiltrosHistorial,
  type RegistroHistorial,
  type TipoGastoHistorial,
} from "@/types/historial";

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

// ---------------------------------------------------------------------------
// Filtros del historial <-> query string de la URL
// ---------------------------------------------------------------------------

type SearchParamsLike = Record<string, string | string[] | undefined>;

const TIPOS_VALIDOS: TipoGastoHistorial[] = ["ticket", "servicio", "recurrente"];
const FECHA_REGEX = /^\d{4}-\d{2}-\d{2}$/;

function primerValor(valor: string | string[] | undefined): string {
  if (Array.isArray(valor)) return valor[0] ?? "";
  return valor ?? "";
}

export function filtrosDesdeSearchParams(
  searchParams: SearchParamsLike,
): FiltrosHistorial {
  const tipo = primerValor(searchParams.tipo);
  const desde = primerValor(searchParams.desde);
  const hasta = primerValor(searchParams.hasta);
  const proveedor = primerValor(searchParams.proveedor);

  return {
    busqueda: primerValor(searchParams.q),
    tipoGasto: TIPOS_VALIDOS.includes(tipo as TipoGastoHistorial)
      ? (tipo as TipoGastoHistorial)
      : "todos",
    proveedorId: proveedor || FILTROS_HISTORIAL_VACIOS.proveedorId,
    fechaInicio: FECHA_REGEX.test(desde) ? desde : "",
    fechaFin: FECHA_REGEX.test(hasta) ? hasta : "",
  };
}

export function filtrosAQueryString(filtros: FiltrosHistorial): string {
  const params = new URLSearchParams();
  const busqueda = filtros.busqueda.trim();

  if (busqueda) params.set("q", busqueda);
  if (filtros.tipoGasto !== "todos") params.set("tipo", filtros.tipoGasto);
  if (filtros.proveedorId !== "todos") params.set("proveedor", filtros.proveedorId);
  if (filtros.fechaInicio) params.set("desde", filtros.fechaInicio);
  if (filtros.fechaFin) params.set("hasta", filtros.fechaFin);

  return params.toString();
}

export function hayFiltrosActivos(filtros: FiltrosHistorial): boolean {
  return filtrosAQueryString(filtros) !== "";
}

export function esRangoFechasInvalido(filtros: FiltrosHistorial): boolean {
  return Boolean(
    filtros.fechaInicio &&
      filtros.fechaFin &&
      filtros.fechaInicio > filtros.fechaFin,
  );
}
