import { ServiciosGrid } from "@/components/servicios/serviciosGrid";
import { getProveedores } from "@/services/proveedores.service";
import { getServicios } from "@/services/servicios.service";
import type { Proveedor } from "@/types/proveedor";
import type { Servicio } from "@/types/servicio";

export default async function ServiciosPage() {
  let servicios: Servicio[] = [];
  let proveedores: Proveedor[] = [];
  let errorInicial: string | null = null;

  const [serviciosResult, proveedoresResult] = await Promise.allSettled([
    getServicios(),
    getProveedores(),
  ]);

  if (serviciosResult.status === "fulfilled") {
    servicios = serviciosResult.value;
  } else {
    errorInicial =
      serviciosResult.reason instanceof Error
        ? serviciosResult.reason.message
        : "No se pudieron cargar los servicios registrados.";
  }

  if (proveedoresResult.status === "fulfilled") {
    proveedores = proveedoresResult.value;
  }

  return (
    <div className="flex flex-col gap-6 w-full max-w-full min-w-0">
      <div className="flex flex-col gap-1">
        <h1 className="text-2xl font-bold tracking-tight">Servicios</h1>
        <p className="text-sm text-muted-foreground">
          Administra los servicios operativos y recurrentes, controla importes,
          frecuencias de pago, vencimientos y recordatorios.
        </p>
      </div>

      <ServiciosGrid
        initialServicios={servicios}
        proveedores={proveedores}
        errorInicial={errorInicial}
      />
    </div>
  );
}
