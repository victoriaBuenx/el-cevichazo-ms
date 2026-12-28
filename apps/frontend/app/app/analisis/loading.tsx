import { Skeleton } from "@/components/ui/skeleton";

export default function AnalisisLoading() {
  return (
    <div className="flex flex-col gap-6 w-full max-w-full min-w-0">
      <div className="flex flex-col gap-2">
        <Skeleton className="h-8 w-56" />
        <Skeleton className="h-4 w-[520px] max-w-full" />
      </div>

      {/* Barra de filtros */}
      <div className="rounded-xl border border-border/60 bg-card p-4 flex flex-col gap-3">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <Skeleton className="h-8 w-full max-w-lg rounded-lg" />
          <Skeleton className="h-8 w-28 rounded-md" />
        </div>
        <div className="flex flex-wrap items-center gap-2.5 pt-2.5 border-t border-border/50">
          <Skeleton className="h-8 w-36 rounded-lg" />
          <Skeleton className="h-8 w-36 rounded-lg" />
          <Skeleton className="h-8 w-44 rounded-lg" />
          <Skeleton className="h-8 w-40 rounded-lg" />
          <Skeleton className="h-8 w-40 rounded-lg" />
        </div>
      </div>

      {/* Tarjetas de indicadores */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Skeleton className="h-32 rounded-xl" />
        <Skeleton className="h-32 rounded-xl" />
        <Skeleton className="h-32 rounded-xl" />
        <Skeleton className="h-32 rounded-xl" />
      </div>

      {/* Gráfica de comportamiento por periodo */}
      <div className="rounded-xl border border-border/60 bg-card p-5 flex flex-col gap-4">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-col gap-1.5">
            <Skeleton className="h-5 w-72 max-w-full" />
            <Skeleton className="h-3.5 w-96 max-w-full" />
          </div>
          <Skeleton className="h-8 w-52 rounded-lg" />
        </div>
        <Skeleton className="h-56 w-full rounded-lg" />
      </div>

      {/* Distribución por tipo y proveedor */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
        <Skeleton className="h-80 rounded-xl" />
        <Skeleton className="h-80 rounded-xl" />
      </div>

      {/* Comparación entre periodos */}
      <Skeleton className="h-72 rounded-xl" />
    </div>
  );
}
