"use server";

import { revalidatePath } from "next/cache";
import {
  createServicio,
  updateServicio,
  updateServicioStatus,
} from "@/services/servicios.service";
import {
  FRECUENCIAS_PAGO,
  type FrecuenciaPago,
  type Servicio,
} from "@/types/servicio";

type ServicioPayloadInput = {
  name: string;
  description?: string | null;
  supplierId?: string | null;
  amount?: number | null;
  paymentFrequency: FrecuenciaPago;
  nextDueDate?: string | null;
  reminderEnabled: boolean;
  reminderDaysBefore?: number | null;
};

type ActionResult = {
  success: boolean;
  message: string;
  servicio?: Servicio;
};

const VALID_FRECUENCIAS = new Set<string>(
  FRECUENCIAS_PAGO.map((f) => f.value),
);

function validarYNormalizarPayload(data: ServicioPayloadInput):
  | { ok: true; payload: ServicioPayloadInput }
  | { ok: false; message: string } {
  const nombreLimpio = data.name?.trim() ?? "";
  if (!nombreLimpio) {
    return {
      ok: false,
      message: "El nombre del servicio es obligatorio.",
    };
  }
  if (nombreLimpio.length > 150) {
    return {
      ok: false,
      message: "El nombre del servicio no puede exceder 150 caracteres.",
    };
  }

  const descripcionLimpia = data.description?.trim() || null;
  if (descripcionLimpia && descripcionLimpia.length > 500) {
    return {
      ok: false,
      message: "La descripción no puede exceder 500 caracteres.",
    };
  }

  if (!VALID_FRECUENCIAS.has(data.paymentFrequency)) {
    return {
      ok: false,
      message: "Selecciona una frecuencia de pago válida.",
    };
  }

  const importeNormalizado =
    data.amount === undefined || data.amount === null
      ? null
      : Number(data.amount);

  if (
    importeNormalizado !== null &&
    (Number.isNaN(importeNormalizado) ||
      !Number.isFinite(importeNormalizado) ||
      importeNormalizado < 0)
  ) {
    return {
      ok: false,
      message: "El importe debe ser una cantidad válida mayor o igual a $0.00.",
    };
  }

  const fechaNormalizada = data.nextDueDate?.trim() || null;
  if (fechaNormalizada && !/^\d{4}-\d{2}-\d{2}$/.test(fechaNormalizada)) {
    return {
      ok: false,
      message: "La próxima fecha de vencimiento no tiene un formato válido.",
    };
  }

  const reminderEnabled = Boolean(data.reminderEnabled);
  let reminderDaysBefore: number | null = null;

  if (reminderEnabled) {
    const dias =
      data.reminderDaysBefore === undefined || data.reminderDaysBefore === null
        ? NaN
        : Number(data.reminderDaysBefore);

    if (!Number.isInteger(dias) || dias < 1 || dias > 365) {
      return {
        ok: false,
        message:
          "Indica entre 1 y 365 días de anticipación para el recordatorio.",
      };
    }
    reminderDaysBefore = dias;
  }

  return {
    ok: true,
    payload: {
      name: nombreLimpio,
      description: descripcionLimpia,
      supplierId: data.supplierId?.trim() || null,
      amount: importeNormalizado,
      paymentFrequency: data.paymentFrequency,
      nextDueDate: fechaNormalizada,
      reminderEnabled,
      reminderDaysBefore,
    },
  };
}

export async function crearServicioAction(
  data: ServicioPayloadInput,
): Promise<ActionResult> {
  const validacion = validarYNormalizarPayload(data);
  if (!validacion.ok) {
    return { success: false, message: validacion.message };
  }

  try {
    const servicio = await createServicio(validacion.payload);
    revalidatePath("/app/gastos/servicios");

    return {
      success: true,
      message: "Servicio registrado correctamente.",
      servicio,
    };
  } catch (error) {
    return {
      success: false,
      message:
        error instanceof Error
          ? error.message
          : "Ocurrió un error al registrar el servicio.",
    };
  }
}

export async function actualizarServicioAction(
  data: ServicioPayloadInput & { id: string },
): Promise<ActionResult> {
  if (!data.id) {
    return {
      success: false,
      message: "ID de servicio requerido.",
    };
  }

  const validacion = validarYNormalizarPayload(data);
  if (!validacion.ok) {
    return { success: false, message: validacion.message };
  }

  try {
    const servicio = await updateServicio(data.id, validacion.payload);
    revalidatePath("/app/gastos/servicios");

    return {
      success: true,
      message: "Servicio actualizado correctamente.",
      servicio,
    };
  } catch (error) {
    return {
      success: false,
      message:
        error instanceof Error
          ? error.message
          : "Ocurrió un error al actualizar el servicio.",
    };
  }
}

export async function cambiarEstatusServicioAction(data: {
  id: string;
  isActive: boolean;
}): Promise<ActionResult> {
  if (!data.id) {
    return {
      success: false,
      message: "ID de servicio requerido.",
    };
  }

  try {
    const servicio = await updateServicioStatus(data.id, data.isActive);
    revalidatePath("/app/gastos/servicios");

    return {
      success: true,
      message: data.isActive
        ? "Servicio activado correctamente."
        : "Servicio desactivado correctamente.",
      servicio,
    };
  } catch (error) {
    return {
      success: false,
      message:
        error instanceof Error
          ? error.message
          : "Ocurrió un error al cambiar el estado del servicio.",
    };
  }
}
