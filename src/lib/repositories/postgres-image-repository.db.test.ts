import { afterAll, describe, expect, it } from "vitest";
import { PrismaClient } from "@prisma/client";
import { JPEG_BYTES, PNG_BYTES } from "@/lib/images/test-images";
import { PostgresImageRepository } from "./postgres-image-repository";

/**
 * Pruebas contra una base PostgreSQL REAL de las imágenes (Etapa 17). Se
 * ejecutan con `npm run test:db` (requiere la migración 0003 aplicada).
 * Lo que crean usa ids que empiezan con "ctest-img-" y se borra al terminar.
 */
const prisma = new PrismaClient();
const repository = new PostgresImageRepository(prisma);
const OWNER = "ctest-img-owner";

const imageId = (n: number) => `img-${n.toString(16).padStart(32, "c")}`;

async function ensureOwner() {
  await prisma.user.upsert({
    where: { id: OWNER },
    update: {},
    create: {
      id: OWNER,
      email: `${OWNER}@example.test`,
      name: "Dueño de imágenes de prueba",
      passwordHash: "scrypt$16384$8$1$c2FsdA$aGFzaA",
      role: "CREATOR",
    },
  });
}

afterAll(async () => {
  // Al borrar el usuario se borran sus imágenes (ON DELETE CASCADE).
  await prisma.user.deleteMany({ where: { id: { startsWith: "ctest-img-" } } });
  await prisma.$disconnect();
});

describe("PostgresImageRepository", () => {
  it("guarda y devuelve los mismos bytes, tipo y dueño; cuenta por dueño", async () => {
    await ensureOwner();
    await repository.save({
      id: imageId(1),
      ownerId: OWNER,
      contentType: "image/png",
      byteSize: PNG_BYTES.byteLength,
      data: new Uint8Array(PNG_BYTES),
      createdAt: "2026-12-04T12:00:00.000Z",
    });
    await repository.save({
      id: imageId(2),
      ownerId: OWNER,
      contentType: "image/jpeg",
      byteSize: JPEG_BYTES.byteLength,
      data: new Uint8Array(JPEG_BYTES),
      createdAt: "2026-12-04T12:00:01.000Z",
    });

    const found = await repository.findById(imageId(1));
    expect(found).toMatchObject({ id: imageId(1), ownerId: OWNER, contentType: "image/png", byteSize: PNG_BYTES.byteLength });
    expect(found?.data).toEqual(PNG_BYTES);
    expect(await repository.findById(imageId(99))).toBeNull();
    expect(await repository.countByOwner(OWNER)).toBe(2);
  });

  it("la base rechaza un tipo no permitido, un tamaño que no calza y un id con otra forma", async () => {
    await ensureOwner();
    const base = { ownerId: OWNER, byteSize: PNG_BYTES.byteLength, data: new Uint8Array(PNG_BYTES) };
    await expect(prisma.eventImage.create({ data: { ...base, id: imageId(3), contentType: "image/svg+xml" } })).rejects.toThrow();
    await expect(prisma.eventImage.create({ data: { ...base, id: imageId(4), contentType: "image/png", byteSize: 999 } })).rejects.toThrow();
    await expect(prisma.eventImage.create({ data: { ...base, id: "ctest-img-mal", contentType: "image/png" } })).rejects.toThrow();
  });
});
