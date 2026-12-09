import "server-only";

import { cookies } from "next/headers";
import { API_URL } from "@/lib/api";
import type {
  ActualizarGastoRecurrenteRequest,
  CrearGastoRecurrenteRequest,
  GastoRecurrente,
} from "@/types/gastoRecurrente";

async function getAccessToken(): Promise<string> {
  const cookieStore = await cookies();
  const accessToken = cookieStore.get("access_token")?.value;

  if (!accessToken) {
    throw new Error("No hay una sesión autenticada.");
  }

  return accessToken;
}

async function parseErrorMessage(
  response: Response,
  fallback: string,
): Promise<string> {
  const errorData = await response.json().catch(() => null);

  if (!errorData || typeof errorData !== "object") {
    return fallback;
  }

  if ("message" in errorData && typeof errorData.message === "string") {
    return errorData.message;
  }

  if (
    "errors" in errorData &&
    errorData.errors &&
    typeof errorData.errors === "object"
  ) {
    const messages = Object.values(errorData.errors)
      .flat()
      .filter((item): item is string => typeof item === "string");
    if (messages.length > 0) {
      return messages[0];
    }
  }

  if ("title" in errorData && typeof errorData.title === "string") {
    return errorData.title;
  }

  return fallback;
}

export async function getGastosRecurrentes(): Promise<GastoRecurrente[]> {
  const accessToken = await getAccessToken();

  const response = await fetch(`${API_URL}/api/recurring-expenses`, {
    method: "GET",
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
    cache: "no-store",
  });

  if (!response.ok) {
    const message = await parseErrorMessage(
      response,
      `Error al consultar gastos recurrentes (${response.status}).`,
    );
    throw new Error(message);
  }

  return (await response.json()) as GastoRecurrente[];
}

export async function createGastoRecurrente(
  gasto: CrearGastoRecurrenteRequest,
): Promise<GastoRecurrente> {
  const accessToken = await getAccessToken();

  const response = await fetch(`${API_URL}/api/recurring-expenses`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${accessToken}`,
    },
    body: JSON.stringify(gasto),
    cache: "no-store",
  });

  if (!response.ok) {
    const message = await parseErrorMessage(
      response,
      "No se pudo registrar el gasto recurrente.",
    );
    throw new Error(message);
  }

  return (await response.json()) as GastoRecurrente;
}

export async function updateGastoRecurrente(
  id: string,
  gasto: ActualizarGastoRecurrenteRequest,
): Promise<GastoRecurrente> {
  const accessToken = await getAccessToken();

  const response = await fetch(`${API_URL}/api/recurring-expenses/${id}`, {
    method: "PUT",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${accessToken}`,
    },
    body: JSON.stringify(gasto),
    cache: "no-store",
  });

  if (!response.ok) {
    const message = await parseErrorMessage(
      response,
      "No se pudo actualizar el gasto recurrente.",
    );
    throw new Error(message);
  }

  return (await response.json()) as GastoRecurrente;
}

export async function updateGastoRecurrenteStatus(
  id: string,
  isActive: boolean,
): Promise<GastoRecurrente> {
  const accessToken = await getAccessToken();

  const response = await fetch(
    `${API_URL}/api/recurring-expenses/${id}/status`,
    {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${accessToken}`,
      },
      body: JSON.stringify({ isActive }),
      cache: "no-store",
    },
  );

  if (!response.ok) {
    const message = await parseErrorMessage(
      response,
      "No se pudo actualizar el estado del gasto recurrente.",
    );
    throw new Error(message);
  }

  return (await response.json()) as GastoRecurrente;
}
