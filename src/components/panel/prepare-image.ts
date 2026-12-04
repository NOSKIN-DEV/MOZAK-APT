import { fitWithin, MAX_IMAGE_BYTES } from "@/lib/images/image-policy";

/**
 * Prepara en el navegador la foto que eligió el organizador, antes de subirla
 * (Etapa 17): la reduce a 1600 px por lado como máximo y la vuelve a comprimir
 * (WebP, o JPEG si el navegador no sabe hacer WebP). Una foto de teléfono de
 * 4–8 MB suele quedar en unos cientos de KB, bajo el límite de 1,5 MB.
 *
 * Volver a dibujar la imagen también descarta sus metadatos (por ejemplo, la
 * ubicación GPS que guardan muchas cámaras).
 */

async function decode(file: Blob): Promise<{ source: CanvasImageSource; width: number; height: number; close: () => void }> {
  if (typeof createImageBitmap === "function") {
    const bitmap = await createImageBitmap(file);
    return { source: bitmap, width: bitmap.width, height: bitmap.height, close: () => bitmap.close() };
  }
  const url = URL.createObjectURL(file);
  try {
    const image = new Image();
    image.src = url;
    await image.decode();
    return { source: image, width: image.naturalWidth, height: image.naturalHeight, close: () => undefined };
  } finally {
    URL.revokeObjectURL(url);
  }
}

function toBlob(canvas: HTMLCanvasElement, type: string, quality: number): Promise<Blob | null> {
  return new Promise((resolve) => canvas.toBlob(resolve, type, quality));
}

export async function prepareImage(file: File): Promise<Blob> {
  if (file.type && !file.type.startsWith("image/")) {
    throw new Error("El archivo elegido no es una imagen.");
  }

  let decoded: Awaited<ReturnType<typeof decode>>;
  try {
    decoded = await decode(file);
  } catch {
    throw new Error("No se pudo leer la imagen. Prueba con una foto JPG o PNG.");
  }

  try {
    const { width, height } = fitWithin(decoded.width, decoded.height);
    if (width === 0 || height === 0) {
      throw new Error("No se pudo leer la imagen. Prueba con una foto JPG o PNG.");
    }
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const context = canvas.getContext("2d");
    if (!context) {
      throw new Error("Este navegador no permite preparar la imagen.");
    }
    // Fondo blanco: una imagen con transparencia no queda negra al pasar a JPEG.
    context.fillStyle = "#ffffff";
    context.fillRect(0, 0, width, height);
    context.drawImage(decoded.source, 0, 0, width, height);

    let blob = await toBlob(canvas, "image/webp", 0.82);
    if (!blob || blob.type !== "image/webp") {
      blob = await toBlob(canvas, "image/jpeg", 0.85);
    }
    if (blob && blob.size > MAX_IMAGE_BYTES) {
      blob = await toBlob(canvas, "image/jpeg", 0.7);
    }
    if (!blob) {
      throw new Error("No se pudo preparar la imagen.");
    }
    if (blob.size > MAX_IMAGE_BYTES) {
      throw new Error("La imagen sigue pesando más de 1,5 MB. Prueba con otra foto.");
    }
    return blob;
  } finally {
    decoded.close();
  }
}
