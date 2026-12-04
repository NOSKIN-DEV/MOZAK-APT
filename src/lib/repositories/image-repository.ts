import type { AllowedImageType } from "@/lib/images/image-policy";

/** Imagen subida por un organizador (Etapa 17). Los bytes ya fueron validados. */
export interface StoredImage {
  id: string;
  ownerId: string;
  contentType: AllowedImageType;
  byteSize: number;
  data: Uint8Array<ArrayBuffer>;
  /** ISO 8601. */
  createdAt: string;
}

/**
 * Puerto de almacenamiento de imágenes, con dos implementaciones como los demás
 * repositorios: en memoria (modo mock) y en PostgreSQL (tabla event_image).
 */
export interface ImageRepository {
  save(image: StoredImage): Promise<void>;
  findById(id: string): Promise<StoredImage | null>;
  countByOwner(ownerId: string): Promise<number>;
}
