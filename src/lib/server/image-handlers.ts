import { randomUUID } from "node:crypto";
import {
  detectImageType,
  imageUrlFor,
  isImageId,
  MAX_IMAGE_BYTES,
  MAX_IMAGES_PER_CREATOR,
} from "@/lib/images/image-policy";
import { protectedAction } from "./guard";
import { errorResponse, failure, json } from "./http";
import type { Services } from "./services";

/** Margen para los encabezados del formulario multipart, además de la imagen. */
const MULTIPART_OVERHEAD_BYTES = 16 * 1024;

function newImageId(): string {
  return `img-${randomUUID().replace(/-/g, "")}`;
}

/**
 * Imágenes de los eventos (Etapa 17).
 *
 * - POST /api/creator/images: un CREADOR sube una imagen (multipart/form-data,
 *   campo "file"). Se valida el tamaño y el tipo real por los primeros bytes;
 *   responde la dirección interna que el formulario guarda en el evento.
 * - GET /api/images/<id>: sirve la imagen a cualquiera. El id es aleatorio y no
 *   se puede adivinar; la respuesta prohíbe que el navegador la interprete como
 *   otra cosa (nosniff) y la deja en caché, porque una imagen nunca cambia.
 *
 * Un administrador ve las imágenes al revisar el evento antes de publicarlo,
 * igual que el resto del contenido.
 */
export function createImageHandlers(services: Services) {
  const { images } = services;
  const upload = { role: "CREATOR", mutating: true } as const;

  return {
    upload: (request: Request) =>
      protectedAction(request, services, upload, async (user) => {
        const contentType = (request.headers.get("content-type") ?? "").toLowerCase();
        if (!contentType.startsWith("multipart/form-data")) {
          return errorResponse(415, 'La imagen debe enviarse como archivo (multipart/form-data, campo "file").');
        }

        // Sin largo declarado no se lee el cuerpo: así nunca se carga en memoria algo más grande que el límite.
        const declared = request.headers.get("content-length");
        if (declared === null || declared.trim() === "" || !Number.isFinite(Number(declared))) {
          return errorResponse(411, "Falta el largo del contenido (Content-Length).");
        }
        if (Number(declared) > MAX_IMAGE_BYTES + MULTIPART_OVERHEAD_BYTES) {
          return errorResponse(413, "La imagen supera el máximo de 1,5 MB.");
        }

        let form: FormData;
        try {
          form = await request.formData();
        } catch {
          return errorResponse(400, "No se pudo leer la imagen enviada.");
        }

        const file = form.get("file");
        if (!(file instanceof Blob)) {
          return errorResponse(400, 'Falta la imagen (campo "file").');
        }
        if (file.size === 0) {
          return errorResponse(400, "La imagen está vacía.");
        }
        if (file.size > MAX_IMAGE_BYTES) {
          return errorResponse(413, "La imagen supera el máximo de 1,5 MB.");
        }

        const data = new Uint8Array(await file.arrayBuffer());
        const type = detectImageType(data);
        if (!type) {
          return errorResponse(415, "Formato no permitido: sube una imagen JPG, PNG o WebP.");
        }

        if ((await images.countByOwner(user.id)) >= MAX_IMAGES_PER_CREATOR) {
          return errorResponse(409, `Llegaste al máximo de ${MAX_IMAGES_PER_CREATOR} imágenes por organizador.`, {
            code: "IMAGE_LIMIT",
          });
        }

        const id = newImageId();
        await images.save({
          id,
          ownerId: user.id,
          contentType: type,
          byteSize: data.byteLength,
          data,
          createdAt: new Date().toISOString(),
        });
        return json({ data: { id, url: imageUrlFor(id), contentType: type, byteSize: data.byteLength } }, 201);
      }),

    get: async (_request: Request, id: string): Promise<Response> => {
      if (!isImageId(id)) {
        return errorResponse(404, "Imagen no encontrada.");
      }
      try {
        const image = await images.findById(id);
        if (!image) {
          return errorResponse(404, "Imagen no encontrada.");
        }
        return new Response(image.data, {
          status: 200,
          headers: {
            "Content-Type": image.contentType,
            "Content-Length": String(image.byteSize),
            "Cache-Control": "public, max-age=31536000, immutable",
            "X-Content-Type-Options": "nosniff",
            "Content-Disposition": "inline",
            "Content-Security-Policy": "default-src 'none'; sandbox",
          },
        });
      } catch (error) {
        return failure(error);
      }
    },
  };
}
