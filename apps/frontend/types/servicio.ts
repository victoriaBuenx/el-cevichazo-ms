export type FrecuenciaPago =
  | "semanal"
  | "quincenal"
  | "mensual"
  | "bimestral"
  | "trimestral"
  | "semestral"
  | "anual"
  | "único";

export const FRECUENCIAS_PAGO: { value: FrecuenciaPago; label: string }[] = [
  { value: "semanal", label: "Semanal" },
  { value: "quincenal", label: "Quincenal" },
  { value: "mensual", label: "Mensual" },
  { value: "bimestral", label: "Bimestral" },
  { value: "trimestral", label: "Trimestral" },
  { value: "semestral", label: "Semestral" },
  { value: "anual", label: "Anual" },
  { value: "único", label: "Único" },
];

export const FRECUENCIA_PAGO_LABELS: Record<FrecuenciaPago, string> = {
  semanal: "Semanal",
  quincenal: "Quincenal",
  mensual: "Mensual",
  bimestral: "Bimestral",
  trimestral: "Trimestral",
  semestral: "Semestral",
  anual: "Anual",
  único: "Único",
};

export type Servicio = {
  id: string;
  name: string;
  description?: string | null;
  supplierId?: string | null;
  supplierName?: string | null;
  amount?: number | null;
  paymentFrequency: FrecuenciaPago;
  nextDueDate?: string | null;
  isActive: boolean;
  reminderEnabled: boolean;
  reminderDaysBefore?: number | null;
  createdAt: string;
  updatedAt: string;
};

export type CrearServicioRequest = {
  name: string;
  description?: string | null;
  supplierId?: string | null;
  amount?: number | null;
  paymentFrequency: FrecuenciaPago;
  nextDueDate?: string | null;
  reminderEnabled: boolean;
  reminderDaysBefore?: number | null;
};

export type ActualizarServicioRequest = CrearServicioRequest;

export type ActualizarEstadoServicioRequest = {
  isActive: boolean;
};
