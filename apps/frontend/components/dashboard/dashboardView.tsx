"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  PlusIcon,
  ArrowsClockwiseIcon,
  WarningCircleIcon,
  XIcon,
  CalendarBlankIcon,
} from "@phosphor-icons/react";
import {
  Alert,
  AlertAction,
  AlertDescription,
  AlertTitle,
} from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { TooltipProvider } from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";
import type { DatosDashboard } from "@/types/dashboard";
import { DashboardKpis } from "./dashboardKpis";
import { DashboardPresupuestoCard } from "./dashboardPresupuestoCard";
import { DashboardEvolucionCard } from "./dashboardEvolucionCard";
import { DashboardDistribucionCard } from "./dashboardDistribucionCard";
import { DashboardAtencionCard } from "./dashboardAtencionCard";
import { DashboardAccesosRapidos } from "./dashboardAccesosRapidos";

interface DashboardViewProps {
  datos: DatosDashboard;
  errorInicial?: string | null;
}

export function DashboardView({
  datos,
  errorInicial = null,
}: DashboardViewProps) {
  const router = useRouter();
  const [actualizando, startTransition] = useTransition();

  const [errorMensaje, setErrorMensaje] = useState<string | null>(errorInicial);
  const [prevErrorInicial, setPrevErrorInicial] = useState<string | null>(
    errorInicial,
  );

  if (errorInicial !== prevErrorInicial) {
    setPrevErrorInicial(errorInicial);
    setErrorMensaje(errorInicial);
  }

  const handleActualizar = () => {
    setErrorMensaje(null);
    startTransition(() => {
      router.refresh();
    });
  };

  return (
    <TooltipProvider delay={120}>
      <div className="flex flex-col gap-6 w-full max-w-full min-w-0">
        {/* Encabezado ejecutivo */}
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-col gap-1 min-w-0">
            <h1 className="text-2xl font-bold tracking-tight">Dashboard</h1>
            <p className="text-sm text-muted-foreground flex flex-wrap items-center gap-1.5">
              <span>
                Resumen ejecutivo de gastos operativos y compromisos del
                restaurante
              </span>
              <span className="hidden sm:inline text-border">·</span>
              <span className="inline-flex items-center gap-1 text-xs font-medium text-foreground">
                <CalendarBlankIcon
                  className="size-3.5 text-primary shrink-0"
                  weight="duotone"
                />
                {datos.indicadores.mesActualEtiqueta}
              </span>
            </p>
          </div>

          <div className="flex items-center gap-2 self-start sm:self-auto shrink-0">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleActualizar}
              disabled={actualizando}
              className="gap-1.5 font-medium"
            >
              <ArrowsClockwiseIcon
                className={cn("size-4", actualizando && "animate-spin")}
                weight="bold"
              />
              <span>{actualizando ? "Actualizando..." : "Actualizar"}</span>
            </Button>

            <Button
              size="sm"
              render={<Link href="/app/gastos/tickets" />}
              className="gap-1.5 font-semibold shadow-xs"
            >
              <PlusIcon className="size-4" weight="bold" />
              <span>Registrar gasto</span>
            </Button>
          </div>
        </div>

        {errorMensaje && (
          <Alert
            variant="destructive"
            className="border-destructive/40 bg-destructive/5"
          >
            <WarningCircleIcon className="size-4" weight="fill" />
            <AlertTitle>
              Algunas secciones no pudieron consultarse por completo
            </AlertTitle>
            <AlertDescription>{errorMensaje}</AlertDescription>
            <AlertAction>
              <div className="flex items-center gap-1">
                <Button
                  type="button"
                  variant="outline"
                  size="xs"
                  onClick={handleActualizar}
                  disabled={actualizando}
                >
                  Reintentar
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-xs"
                  onClick={() => setErrorMensaje(null)}
                  aria-label="Cerrar mensaje"
                >
                  <XIcon className="size-3.5" />
                </Button>
              </div>
            </AlertAction>
          </Alert>
        )}

        <div
          aria-busy={actualizando}
          className={cn(
            "flex flex-col gap-6 transition-opacity w-full max-w-full min-w-0",
            actualizando && "opacity-60",
          )}
        >
          {/* 1. Indicadores principales */}
          <DashboardKpis indicadores={datos.indicadores} />

          {/* Seguimiento presupuestal visual (solo cuando exista presupuesto configurado) */}
          {datos.indicadores.presupuesto && (
            <DashboardPresupuestoCard
              presupuesto={datos.indicadores.presupuesto}
              mesActualEtiqueta={datos.indicadores.mesActualEtiqueta}
            />
          )}

          {/* 2. Comportamiento y distribución de gastos */}
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 w-full max-w-full min-w-0">
            <div className="lg:col-span-7 flex min-w-0">
              <DashboardEvolucionCard puntos={datos.evolucionMensual} />
            </div>
            <div className="lg:col-span-5 flex min-w-0">
              <DashboardDistribucionCard
                mesActualEtiqueta={datos.indicadores.mesActualEtiqueta}
                proveedoresMes={datos.distribucionProveedoresMes}
                metodosMes={datos.distribucionMetodoMes}
                gastoTotalMes={datos.indicadores.gastoMesActual}
              />
            </div>
          </div>

          {/* 3 y 4. Información que requiere atención y Accesos rápidos */}
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 w-full max-w-full min-w-0">
            <div className="lg:col-span-7 flex min-w-0">
              <DashboardAtencionCard
                elementos={datos.elementosAtencion}
                resumen={datos.resumenAtencion}
              />
            </div>
            <div className="lg:col-span-5 flex min-w-0">
              <DashboardAccesosRapidos />
            </div>
          </div>
        </div>
      </div>
    </TooltipProvider>
  );
}
