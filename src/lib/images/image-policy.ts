/**
 * Reglas de las imágenes que suben los organizadores (Etapa 17).
 *
 * Se usan en el navegador (para achicar la foto antes de subirla) y en el
 * servidor (para validarla). No dependen de Node ni del DOM.
 *
 * - Formatos: JPEG, PNG y WebP. El tipo se decide por los primeros bytes del
 *   archivo, no por su nombre ni por lo que declara el navegador. SVG queda
 *   fuera a propósito: puede llevar código.
 * - Tamaño: hasta 1,5 MB por imagen (el navegador la reduce antes a 1600 px
 *   por lado, lo que normalmente deja unos cientos de KB).
 * - Cantidad: hasta 60 imágenes por organizador, para cuidar el espacio del
 *   plan gratuito de la base de datos.
 */

export const ALLOWED_IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"] as const;
export type AllowedImageType = (typeof ALLOWED_IMAGE_TYPES)[number];

export const MAX_IMAGE_BYTES = 1_572_864; // 1,5 MB
export const MAX_IMAGES_PER_CREATOR = 60;
/** Lado mayor, en px, al que el navegador reduce la foto antes de subirla. */
export const MAX_IMAGE_DIMENSION = 1600;

/** Dirección interna con la que se sirve una imagen subida. */
export const IMAGE_URL_PREFIX = "/api/images/";
const IMAGE_ID_PATTERN = /^img-[0-9a-f]{32}$/;
const IMAGE_URL_PATTERN = /^\/api\/images\/img-[0-9a-f]{32}$/;

export function isImageId(value: string): boolean {
  return IMAGE_ID_PATTERN.test(value);
}

/** true si el valor es la dirección interna de una imagen subida (/api/images/img-…). */
export function isUploadedImageUrl(value: string): boolean {
  return IMAGE_URL_PATTERN.test(value);
}

export function imageUrlFor(id: string): string {
  return `${IMAGE_URL_PREFIX}${id}`;
}

function startsWith(bytes: Uint8Array, signature: readonly number[], offset = 0): boolean {
  if (bytes.length < offset + signature.length) {
    return false;
  }
  return signature.every((byte, index) => bytes[offset + index] === byte);
}

/**
 * Tipo real de la imagen según su firma (primeros bytes), o null si no es
 * JPEG, PNG ni WebP. GIF, SVG, HTML o cualquier otro archivo dan null.
 */
export function detectImageType(bytes: Uint8Array): AllowedImageType | null {
  if (startsWith(bytes, [0xff, 0xd8, 0xff])) {
    return "image/jpeg";
  }
  if (startsWith(bytes, [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) {
    return "image/png";
  }
  // RIFF????WEBP
  if (startsWith(bytes, [0x52, 0x49, 0x46, 0x46]) && startsWith(bytes, [0x57, 0x45, 0x42, 0x50], 8)) {
    return "image/webp";
  }
  return null;
}

/** Medidas para que la imagen quepa en un cuadrado de `max` px sin deformarse ni agrandarse. */
export function fitWithin(width: number, height: number, max: number = MAX_IMAGE_DIMENSION): { width: number; height: number } {
  if (!(width > 0) || !(height > 0)) {
    return { width: 0, height: 0 };
  }
  const scale = Math.min(1, max / Math.max(width, height));
  return { width: Math.max(1, Math.round(width * scale)), height: Math.max(1, Math.round(height * scale)) };
}
