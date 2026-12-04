import { createImageHandlers } from "@/lib/server/image-handlers";
import { getServices } from "@/lib/server/container";

// Siempre dinámica: depende de la cookie de sesión.
export const dynamic = "force-dynamic";

/** POST /api/creator/images — un creador sube una imagen para su evento (Etapa 17). */
export async function POST(request: Request) {
  return createImageHandlers(await getServices()).upload(request);
}
