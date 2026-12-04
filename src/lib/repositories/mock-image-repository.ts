import type { ImageRepository, StoredImage } from "./image-repository";
import type { MemoryStore } from "./memory-store";

/** Imágenes en la memoria del servidor (modo mock). Se pierden al reiniciar, como el resto del modo mock. */
export class MockImageRepository implements ImageRepository {
  constructor(private readonly store: MemoryStore) {}

  async save(image: StoredImage): Promise<void> {
    if (this.store.images.some((stored) => stored.id === image.id)) {
      throw new Error(`Ya existe una imagen con el id ${image.id}`);
    }
    // Copia de los bytes: quien llamó no puede cambiar lo guardado.
    this.store.images.push({ ...image, data: new Uint8Array(image.data) });
  }

  async findById(id: string): Promise<StoredImage | null> {
    const image = this.store.images.find((stored) => stored.id === id);
    return image ? { ...image, data: new Uint8Array(image.data) } : null;
  }

  async countByOwner(ownerId: string): Promise<number> {
    return this.store.images.filter((image) => image.ownerId === ownerId).length;
  }
}
