export interface ApiIssue {
  path: string;
  message: string;
}

/** Error de la API con el mensaje en español que ya viene listo para mostrar. */
export class ApiError extends Error {
  constructor(
    readonly status: number,
    message: string,
    readonly code?: string,
    readonly issues: ApiIssue[] = [],
  ) {
    super(message);
    this.name = "ApiError";
  }
}

/** Lee la respuesta JSON de la API; lanza ApiError si no es exitosa. */
async function readResponse<T>(response: Response): Promise<T> {
  const payload = (await response.json().catch(() => null)) as
    | { error?: string; code?: string; issues?: ApiIssue[] }
    | null;
  if (!response.ok) {
    throw new ApiError(response.status, payload?.error ?? "Ocurrió un error inesperado. Intenta de nuevo.", payload?.code, payload?.issues ?? []);
  }
  return payload as T;
}

/** Llama a la API interna con la cookie de sesión y cuerpo JSON; lanza ApiError si la respuesta no es exitosa. */
export async function api<T>(url: string, options: { method?: string; body?: unknown } = {}): Promise<T> {
  const hasBody = options.body !== undefined;
  const response = await fetch(url, {
    method: options.method ?? "GET",
    headers: hasBody ? { "Content-Type": "application/json" } : undefined,
    body: hasBody ? JSON.stringify(options.body) : undefined,
    credentials: "same-origin",
  });
  return readResponse<T>(response);
}

export interface UploadedImage {
  id: string;
  /** Dirección interna (/api/images/img-…) que se guarda en el evento. */
  url: string;
}

/** Sube una imagen ya preparada (ver prepare-image.ts) para un evento del creador (Etapa 17). */
export async function uploadImage(image: Blob): Promise<UploadedImage> {
  const extension = image.type === "image/webp" ? "webp" : image.type === "image/png" ? "png" : "jpg";
  const form = new FormData();
  form.append("file", image, `imagen.${extension}`);
  // Sin Content-Type a mano: el navegador lo arma con el separador del formulario.
  const response = await fetch("/api/creator/images", { method: "POST", body: form, credentials: "same-origin" });
  const body = await readResponse<{ data: UploadedImage }>(response);
  return body.data;
}

export function messageOf(error: unknown): string {
  return error instanceof Error ? error.message : "Ocurrió un error inesperado. Intenta de nuevo.";
}
