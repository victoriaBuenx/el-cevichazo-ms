"use server";

import { revalidatePath } from "next/cache";
import {
  createGastoRecurrente,
  updateGastoRecurrente,
  updateGastoRecurrenteStatus,
} from "@/services/gastos-recurrentes.service";
import type {
  CrearGastoRecurrenteRequest,
  GastoRecurrente,
} from "@/types/gastoRecurrente";
import { FRECUENCIAS_PAGO, type FrecuenciaPago } from "@/types/servicio";

type ActionResult = {
  success: boolean;
  message: string;
  gastoRecurrente?: GastoRecurrente;
};

const VALID_FRECUENCIAS = new Set<string>(
  FRECUENCIAS_PAGO.map((f) => f.value),
);

function validarYNormalizarPayload(data: CrearGastoRecurrenteRequest):
  | { ok: true; payload: CrearGastoRecurrenteRequest }
  | { ok: false; message: string } {
  const nombreLimpio = data.name?.trim() ?? "";
  if (!nombreLimpio) {
    return {
      ok: false,
      message: "El nombre del gasto recurrente es obligatorio.",
    };
  }
  if (nombreLimpio.length > 150) {
    return {
      ok: false,
      message: "El nombre del gasto recurrente no puede exceder 150 caracteres.",
    };
  }

  const importe = Number(data.estimatedAmount);
  if (Number.isNaN(importe) || !Number.isFinite(importe) || importe < 0) {
    return {
      ok: false,
      message: "El importe estimado debe ser una cantidad válida mayor o igual a $0.00.",
    };
  }

  if (!VALID_FRECUENCIAS.has(data.paymentFrequency)) {
    return {
      ok: false,
      message: "Selecciona una frecuencia de recurrencia válida.",
    };
  }

  const startDate = data.startDate?.trim() ?? "";
  if (!/^\d{4}-\d{2}-\d{2}$/.test(startDate)) {
    return {
      ok: false,
      message: "La fecha de inicio es obligatoria y debe tener formato válido.",
    };
  }

  const nextDueDate = data.nextDueDate?.trim() ?? "";
  if (!/^\d{4}-\d{2}-\d{2}$/.test(nextDueDate)) {
    return {
      ok: false,
      message: "La próxima fecha de vencimiento es obligatoria y debe tener formato válido.",
    };
  }

  if (nextDueDate < startDate) {
    return {
      ok: false,
      message: "La próxima fecha de vencimiento no puede ser anterior a la fecha de inicio.",
    };
  }

  return {
    ok: true,
    payload: {
      name: nombreLimpio,
      estimatedAmount: importe,
      paymentFrequency: data.paymentFrequency as FrecuenciaPago,
      startDate,
      nextDueDate,
      supplierId: data.supplierId || null,
      serviceId: data.serviceId || null,
    },
  };
}

export async function crearGastoRecurrenteAction(
  data: CrearGastoRecurrenteRequest,
): Promise<ActionResult> {
  try {
    const validacion = validarYNormalizarPayload(data);
    if (!validacion.ok) {
      return { success: false, message: validacion.message };
    }

    const creado = await createGastoRecurrente(validacion.payload);
    revalidatePath("/app/gastos/recurrentes");

    return {
      success: true,
      message: `Gasto recurrente "${creado.name}" registrado correctamente.`,
      gastoRecurrente: creado,
    };
  } catch (error) {
    const message =
      error instanceof Error
        ? error.message
        : "No se pudo registrar el gasto recurrente.";
    return { success: false, message };
  }
}

export async function actualizarGastoRecurrenteAction(
  id: string,
  data: CrearGastoRecurrenteRequest,
): Promise<ActionResult> {
  try {
    const validacion = validarYNormalizarPayload(data);
    if (!validacion.ok) {
      return { success: false, message: validacion.message };
    }

    const actualizado = await updateGastoRecurrente(id, validacion.payload);
    revalidatePath("/app/gastos/recurrentes");

    return {
      success: true,
      message: `Gasto recurrente "${actualizado.name}" actualizado correctamente.`,
      gastoRecurrente: actualizado,
    };
  } catch (error) {
    const message =
      error instanceof Error
        ? error.message
        : "No se pudo actualizar el gasto recurrente.";
    return { success: false, message };
  }
}

export async function cambiarEstadoGastoRecurrenteAction(
  id: string,
  isActive: boolean,
): Promise<ActionResult> {
  try {
    const actualizado = await updateGastoRecurrenteStatus(id, isActive);
    revalidatePath("/app/gastos/recurrentes");

    return {
      success: true,
      message: isActive
        ? `Gasto recurrente "${actualizado.name}" activado correctamente.`
        : `Gasto recurrente "${actualizado.name}" desactivado correctamente.`,
      gastoRecurrente: actualizado,
    };
  } catch (error) {
    const message =
      error instanceof Error
        ? error.message
        : "No se pudo actualizar el estado del gasto recurrente.";
    return { success: false, message };
  }
}
