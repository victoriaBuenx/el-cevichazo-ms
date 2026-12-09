import { GastosRecurrentesGrid } from "@/components/gastos-recurrentes/gastosRecurrentesGrid";
import { getGastosRecurrentes } from "@/services/gastos-recurrentes.service";
import { getProveedores } from "@/services/proveedores.service";
import { getServicios } from "@/services/servicios.service";
import type { GastoRecurrente } from "@/types/gastoRecurrente";
import type { Proveedor } from "@/types/proveedor";
import type { Servicio } from "@/types/servicio";

export default async function RecurrentesPage() {
  let gastos: GastoRecurrente[] = [];
  let proveedores: Proveedor[] = [];
  let servicios: Servicio[] = [];
  let errorInicial: string | null = null;

  const [gastosResult, proveedoresResult, serviciosResult] =
    await Promise.allSettled([
      getGastosRecurrentes(),
      getProveedores(),
      getServicios(),
    ]);

  if (gastosResult.status === "fulfilled") {
    gastos = gastosResult.value;
  } else {
    errorInicial =
      gastosResult.reason instanceof Error
        ? gastosResult.reason.message
        : "No se pudieron cargar los gastos recurrentes registrados.";
  }

  if (proveedoresResult.status === "fulfilled") {
    proveedores = proveedoresResult.value;
  }

  if (serviciosResult.status === "fulfilled") {
    servicios = serviciosResult.value;
  }

  return (
    <div className="flex flex-col gap-6 w-full max-w-full min-w-0">
      <div className="flex flex-col gap-1">
        <h1 className="text-2xl font-bold tracking-tight">
          Gastos Recurrentes
        </h1>
        <p className="text-sm text-muted-foreground">
          Programa y administra los gastos recurrentes del sistema, sus importes
          estimados, frecuencias de pago y vencimientos.
        </p>
      </div>

      <GastosRecurrentesGrid
        initialGastos={gastos}
        proveedores={proveedores}
        servicios={servicios}
        errorInicial={errorInicial}
      />
    </div>
  );
}
