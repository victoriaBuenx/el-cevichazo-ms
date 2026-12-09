import type { FrecuenciaPago } from "./servicio";

export type GastoRecurrente = {
  id: string;
  name: string;
  estimatedAmount: number;
  paymentFrequency: FrecuenciaPago;
  startDate: string;
  nextDueDate: string;
  supplierId?: string | null;
  supplierName?: string | null;
  serviceId?: string | null;
  serviceName?: string | null;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
};

export type CrearGastoRecurrenteRequest = {
  name: string;
  estimatedAmount: number;
  paymentFrequency: FrecuenciaPago;
  startDate: string;
  nextDueDate: string;
  supplierId?: string | null;
  serviceId?: string | null;
};

export type ActualizarGastoRecurrenteRequest = CrearGastoRecurrenteRequest;

export type ActualizarEstadoGastoRecurrenteRequest = {
  isActive: boolean;
};
