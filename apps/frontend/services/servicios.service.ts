import "server-only";

import { cookies } from "next/headers";
import { API_URL } from "@/lib/api";
import type {
  Servicio,
  CrearServicioRequest,
  ActualizarServicioRequest,
} from "@/types/servicio";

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

  if ("errors" in errorData && errorData.errors && typeof errorData.errors === "object") {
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

export async function getServicios(): Promise<Servicio[]> {
  const accessToken = await getAccessToken();

  const response = await fetch(`${API_URL}/api/services`, {
    method: "GET",
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
    cache: "no-store",
  });

  if (!response.ok) {
    const message = await parseErrorMessage(
      response,
      `Error al consultar servicios (${response.status}).`,
    );
    throw new Error(message);
  }

  return (await response.json()) as Servicio[];
}

export async function createServicio(
  servicio: CrearServicioRequest,
): Promise<Servicio> {
  const accessToken = await getAccessToken();

  const response = await fetch(`${API_URL}/api/services`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${accessToken}`,
    },
    body: JSON.stringify(servicio),
    cache: "no-store",
  });

  if (!response.ok) {
    const message = await parseErrorMessage(
      response,
      "No se pudo registrar el servicio.",
    );
    throw new Error(message);
  }

  return (await response.json()) as Servicio;
}

export async function updateServicio(
  id: string,
  servicio: ActualizarServicioRequest,
): Promise<Servicio> {
  const accessToken = await getAccessToken();

  const response = await fetch(`${API_URL}/api/services/${id}`, {
    method: "PUT",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${accessToken}`,
    },
    body: JSON.stringify(servicio),
    cache: "no-store",
  });

  if (response.status === 404) {
    const message = await parseErrorMessage(
      response,
      "No se encontró el servicio que intentas editar.",
    );
    throw new Error(message);
  }

  if (!response.ok) {
    const message = await parseErrorMessage(
      response,
      "No se pudo actualizar el servicio.",
    );
    throw new Error(message);
  }

  return (await response.json()) as Servicio;
}

export async function updateServicioStatus(
  id: string,
  isActive: boolean,
): Promise<Servicio> {
  const accessToken = await getAccessToken();

  const response = await fetch(`${API_URL}/api/services/${id}/status`, {
    method: "PATCH",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${accessToken}`,
    },
    body: JSON.stringify({ isActive }),
    cache: "no-store",
  });

  if (response.status === 404) {
    const message = await parseErrorMessage(
      response,
      "No se encontró el servicio.",
    );
    throw new Error(message);
  }

  if (!response.ok) {
    const message = await parseErrorMessage(
      response,
      "No se pudo cambiar el estado del servicio.",
    );
    throw new Error(message);
  }

  return (await response.json()) as Servicio;
}
