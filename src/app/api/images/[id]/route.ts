import { createImageHandlers } from "@/lib/server/image-handlers";
import { getServices } from "@/lib/server/container";

interface RouteParams {
  params: Promise<{ id: string }>;
}

// Se lee de la base en cada petición; la caché la maneja el encabezado Cache-Control de la respuesta.
export const dynamic = "force-dynamic";

/** GET /api/images/[id] — imagen subida por un organizador (Etapa 17). */
export async function GET(request: Request, { params }: RouteParams) {
  const { id } = await params;
  return createImageHandlers(await getServices()).get(request, id);
}
