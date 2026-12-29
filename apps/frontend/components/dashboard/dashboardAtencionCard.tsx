"use client";

import Link from "next/link";
import {
  BellRingingIcon,
  CheckCircleIcon,
  HourglassHighIcon,
  WrenchIcon,
  ArrowsCounterClockwiseIcon,
  WalletIcon,
  ArrowRightIcon,
} from "@phosphor-icons/react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import type {
  ElementoAtencionDashboard,
  TipoAlertaDashboard,
} from "@/types/dashboard";
import { formatearMonedaDashboard } from "./dashboardUtils";

interface DashboardAtencionCardProps {
  elementos: ElementoAtencionDashboard[];
  resumen: {
    pagosPendientes: number;
    serviciosPorAtender: number;
    recurrentesPorAtender: number;
  };
}

function IconoTipoAlerta({ tipo }: { tipo: TipoAlertaDashboard }) {
  if (tipo === "pago_pendiente") {
    return <HourglassHighIcon className="size-4 shrink-0" weight="duotone" />;
  }
  if (tipo === "servicio_vencimiento") {
    return <WrenchIcon className="size-4 shrink-0" weight="duotone" />;
  }
  if (tipo === "recurrente_vencimiento") {
    return (
      <ArrowsCounterClockwiseIcon className="size-4 shrink-0" weight="duotone" />
    );
  }
  return <WalletIcon className="size-4 shrink-0" weight="duotone" />;
}

const LIMITE_VISIBLE = 5;

export function DashboardAtencionCard({
  elementos,
  resumen,
}: DashboardAtencionCardProps) {
  const visibles = elementos.slice(0, LIMITE_VISIBLE);
  const restantes = Math.max(0, elementos.length - LIMITE_VISIBLE);

  return (
    <Card className="border-border/60 shadow-xs flex flex-col justify-between w-full max-w-full min-w-0">
      <div>
        <CardHeader className="flex flex-row items-start justify-between gap-3 border-b border-border/50 pb-4">
          <div className="flex flex-col gap-1 min-w-0">
            <div className="flex items-center gap-2">
              <div
                className={cn(
                  "flex size-7 shrink-0 items-center justify-center rounded-md",
                  elementos.length > 0
                    ? "bg-amber-500/10 text-amber-600"
                    : "bg-emerald-500/10 text-emerald-600",
                )}
              >
                {elementos.length > 0 ? (
                  <BellRingingIcon className="size-4" weight="duotone" />
                ) : (
                  <CheckCircleIcon className="size-4" weight="duotone" />
                )}
              </div>
              <CardTitle className="text-base font-semibold">
                Requiere atención
              </CardTitle>
            </div>
            <CardDescription className="text-xs">
              Pagos por liquidar y compromisos próximos a su fecha de
              vencimiento.
            </CardDescription>
          </div>

          {elementos.length > 0 && (
            <Badge
              variant="secondary"
              className="bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300 font-semibold text-[11px] px-2 py-0.5 shrink-0"
            >
              {elementos.length}{" "}
              {elementos.length === 1 ? "pendiente" : "pendientes"}
            </Badge>
          )}
        </CardHeader>

        <CardContent className="pt-4">
          {elementos.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-8 text-center">
              <div className="flex size-12 items-center justify-center rounded-full bg-emerald-500/10 text-emerald-600 ring-1 ring-emerald-500/20">
                <CheckCircleIcon className="size-6" weight="duotone" />
              </div>
              <p className="mt-3 text-sm font-semibold text-foreground">
                Todo al corriente
              </p>
              <p className="mt-1 max-w-sm text-xs text-muted-foreground">
                No existen tickets pendientes de pago ni servicios o gastos
                recurrentes próximos a vencer.
              </p>
            </div>
          ) : (
            <div className="flex flex-col gap-2.5">
              {visibles.map((item) => {
                const esCritico = item.nivel === "critico";
                return (
                  <Link
                    key={item.id}
                    href={item.href}
                    className="group flex items-center justify-between gap-3 rounded-lg border border-border/60 bg-background/60 px-3 py-2.5 transition-all hover:border-primary/40 hover:bg-muted/40"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div
                        className={cn(
                          "flex size-8 shrink-0 items-center justify-center rounded-lg",
                          esCritico
                            ? "bg-destructive/10 text-destructive"
                            : "bg-amber-500/10 text-amber-600 dark:text-amber-400",
                        )}
                      >
                        <IconoTipoAlerta tipo={item.tipo} />
                      </div>

                      <div className="flex flex-col min-w-0">
                        <span className="truncate text-xs font-semibold text-foreground group-hover:text-primary transition-colors">
                          {item.titulo}
                        </span>
                        <span className="truncate text-[11px] text-muted-foreground">
                          {item.subtitulo}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center gap-2.5 shrink-0">
                      <div className="flex flex-col items-end gap-0.5">
                        {item.monto !== null && item.monto !== undefined && (
                          <span className="text-xs font-bold tracking-tight text-foreground tabular-nums">
                            {formatearMonedaDashboard(item.monto)}
                          </span>
                        )}
                        <span
                          className={cn(
                            "rounded-full px-2 py-0.5 text-[10px] font-semibold whitespace-nowrap",
                            esCritico
                              ? "bg-destructive/10 text-destructive"
                              : "bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300",
                          )}
                        >
                          {item.etiquetaEstado}
                        </span>
                      </div>

                      <ArrowRightIcon
                        className="size-3.5 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:text-primary"
                        weight="bold"
                      />
                    </div>
                  </Link>
                );
              })}

              {restantes > 0 && (
                <p className="pt-1 text-center text-[11px] text-muted-foreground">
                  +{restantes}{" "}
                  {restantes === 1
                    ? "compromiso adicional por revisar en sus módulos"
                    : "compromisos adicionales por revisar en sus módulos"}
                </p>
              )}
            </div>
          )}
        </CardContent>
      </div>

      {elementos.length > 0 && (
        <div className="px-4 pb-4 pt-2">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 border-t border-border/40 pt-2.5 text-[11px] text-muted-foreground">
            {resumen.pagosPendientes > 0 && (
              <span>
                <strong className="text-foreground">
                  {resumen.pagosPendientes}
                </strong>{" "}
                {resumen.pagosPendientes === 1
                  ? "pago pendiente"
                  : "pagos pendientes"}
              </span>
            )}
            {resumen.serviciosPorAtender > 0 && (
              <span>
                <strong className="text-foreground">
                  {resumen.serviciosPorAtender}
                </strong>{" "}
                {resumen.serviciosPorAtender === 1
                  ? "servicio por vencer"
                  : "servicios por vencer"}
              </span>
            )}
            {resumen.recurrentesPorAtender > 0 && (
              <span>
                <strong className="text-foreground">
                  {resumen.recurrentesPorAtender}
                </strong>{" "}
                {resumen.recurrentesPorAtender === 1
                  ? "gasto recurrente próximo"
                  : "gastos recurrentes próximos"}
              </span>
            )}
          </div>
        </div>
      )}
    </Card>
  );
}
