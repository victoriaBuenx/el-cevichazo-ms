"use client";

import type { ElementType } from "react";
import Link from "next/link";
import {
  ReceiptIcon,
  ClockCounterClockwiseIcon,
  StorefrontIcon,
  WrenchIcon,
  ArrowsCounterClockwiseIcon,
  ArrowRightIcon,
} from "@phosphor-icons/react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { cn } from "@/lib/utils";

interface AccesoRapidoItem {
  id: string;
  titulo: string;
  descripcion: string;
  href: string;
  icono: ElementType;
  iconoClase: string;
  destacado?: boolean;
}

const ACCESOS_RAPIDOS: AccesoRapidoItem[] = [
  {
    id: "tickets",
    titulo: "Registrar o gestionar tickets",
    descripcion: "Captura gastos operativos, comprobantes y pagos",
    href: "/app/gastos/tickets",
    icono: ReceiptIcon,
    iconoClase: "bg-primary/10 text-primary ring-primary/20",
    destacado: true,
  },
  {
    id: "historial",
    titulo: "Historial de gastos",
    descripcion: "Consulta movimientos y comprobantes por periodo",
    href: "/app/analisis/historial",
    icono: ClockCounterClockwiseIcon,
    iconoClase: "bg-emerald-500/10 text-emerald-600 ring-emerald-500/20",
  },
  {
    id: "proveedores",
    titulo: "Directorio de proveedores",
    descripcion: "Revisa contactos y actividad de proveedores",
    href: "/app/gastos/proveedores",
    icono: StorefrontIcon,
    iconoClase: "bg-amber-500/10 text-amber-600 ring-amber-500/20",
  },
  {
    id: "servicios",
    titulo: "Administrar servicios",
    descripcion: "Supervisa vencimientos y recordatorios activos",
    href: "/app/gastos/servicios",
    icono: WrenchIcon,
    iconoClase: "bg-sky-500/10 text-sky-600 ring-sky-500/20",
  },
  {
    id: "recurrentes",
    titulo: "Gastos recurrentes",
    descripcion: "Consulta compromisos periódicos programados",
    href: "/app/gastos/recurrentes",
    icono: ArrowsCounterClockwiseIcon,
    iconoClase: "bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 ring-indigo-500/20",
  },
];

export function DashboardAccesosRapidos() {
  return (
    <Card className="border-border/60 shadow-xs w-full max-w-full min-w-0">
      <CardHeader className="border-b border-border/50 pb-4">
        <CardTitle className="text-base font-semibold">
          Accesos rápidos
        </CardTitle>
        <CardDescription className="text-xs">
          Operaciones frecuentes para la administración diaria de gastos.
        </CardDescription>
      </CardHeader>

      <CardContent className="pt-4">
        <div className="flex flex-col gap-2">
          {ACCESOS_RAPIDOS.map((item) => {
            const Icono = item.icono;
            return (
              <Link
                key={item.id}
                href={item.href}
                className={cn(
                  "group flex items-center justify-between gap-3 rounded-lg border px-3 py-2.5 transition-all",
                  item.destacado
                    ? "border-primary/30 bg-primary/[0.04] hover:border-primary/50 hover:bg-primary/[0.08]"
                    : "border-border/60 bg-background/60 hover:border-border hover:bg-muted/40",
                )}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div
                    className={cn(
                      "flex size-8 shrink-0 items-center justify-center rounded-lg ring-1",
                      item.iconoClase,
                    )}
                  >
                    <Icono className="size-4" weight="duotone" />
                  </div>
                  <div className="flex flex-col min-w-0">
                    <span className="truncate text-xs font-semibold text-foreground group-hover:text-primary transition-colors">
                      {item.titulo}
                    </span>
                    <span className="truncate text-[11px] text-muted-foreground">
                      {item.descripcion}
                    </span>
                  </div>
                </div>

                <ArrowRightIcon
                  className="size-3.5 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:text-primary"
                  weight="bold"
                />
              </Link>
            );
          })}
        </div>
      </CardContent>
    </Card>
  );
}
