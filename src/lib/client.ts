"use client";

type ApiEnvelope<T> = { data: T } | { error: string; details?: unknown };

export async function apiRequest<T>(
  url: string,
  init?: RequestInit,
): Promise<T> {
  const response = await fetch(url, {
    ...init,
    cache: "no-store",
    headers: {
      ...(init?.body ? { "Content-Type": "application/json" } : {}),
      ...init?.headers,
    },
  });

  let payload: ApiEnvelope<T>;
  try {
    payload = (await response.json()) as ApiEnvelope<T>;
  } catch {
    throw new Error("The server returned an unreadable response.");
  }

  if (!response.ok || !("data" in payload)) {
    throw new Error("error" in payload ? payload.error : "The request could not be completed.");
  }
  return payload.data;
}

export function getErrorMessage(error: unknown) {
  return error instanceof Error ? error.message : "Something went wrong. Please try again.";
}
