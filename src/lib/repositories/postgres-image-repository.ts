import type { PrismaClient } from "@prisma/client";
import { ALLOWED_IMAGE_TYPES, type AllowedImageType } from "@/lib/images/image-policy";
import type { ImageRepository, StoredImage } from "./image-repository";

function toContentType(value: string): AllowedImageType {
  if ((ALLOWED_IMAGE_TYPES as readonly string[]).includes(value)) {
    return value as AllowedImageType;
  }
  // La restricción CHECK de la tabla impide llegar aquí; si pasa, es un dato corrupto.
  throw new Error(`Tipo de imagen no permitido en la base: ${value}`);
}

/** Imágenes de los organizadores en PostgreSQL (tabla event_image, migración 0003). */
export class PostgresImageRepository implements ImageRepository {
  constructor(private readonly prisma: PrismaClient) {}

  async save(image: StoredImage): Promise<void> {
    await this.prisma.eventImage.create({
      data: {
        id: image.id,
        ownerId: image.ownerId,
        contentType: image.contentType,
        byteSize: image.byteSize,
        data: new Uint8Array(image.data),
        createdAt: new Date(image.createdAt),
      },
    });
  }

  async findById(id: string): Promise<StoredImage | null> {
    const row = await this.prisma.eventImage.findUnique({ where: { id } });
    if (!row) {
      return null;
    }
    return {
      id: row.id,
      ownerId: row.ownerId,
      contentType: toContentType(row.contentType),
      byteSize: row.byteSize,
      data: new Uint8Array(row.data),
      createdAt: row.createdAt.toISOString(),
    };
  }

  async countByOwner(ownerId: string): Promise<number> {
    return this.prisma.eventImage.count({ where: { ownerId } });
  }
}
