-- Migración 0003 de MOZAK (APT) — Etapa 17: imágenes subidas por los organizadores.
-- Escrita a mano, igual que 0001 y 0002. Se aplica con `prisma migrate deploy`.
--
-- Qué cambia:
--   1. Tabla event_image: los bytes de cada imagen que sube un organizador, con su
--      tipo y tamaño. El evento no cambia: guarda la dirección /api/images/<id>
--      en image_url o poster_image_url, igual que antes guardaba una dirección web.
--
-- Las restricciones CHECK repiten las reglas de src/lib/images/image-policy.ts
-- (solo JPEG, PNG o WebP; hasta 1,5 MB; el tamaño declarado es el real): son la
-- última línea de defensa si algún código se salta la validación.
-- Si se borra un organizador, se borran sus imágenes (ON DELETE CASCADE).

-- CreateTable
CREATE TABLE "event_image" (
    "id" TEXT NOT NULL,
    "owner_id" TEXT NOT NULL,
    "content_type" TEXT NOT NULL,
    "byte_size" INTEGER NOT NULL,
    "data" BYTEA NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "event_image_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "event_image_id_chk" CHECK ("id" ~ '^img-[0-9a-f]{32}$'),
    CONSTRAINT "event_image_content_type_chk" CHECK ("content_type" IN ('image/jpeg', 'image/png', 'image/webp')),
    CONSTRAINT "event_image_byte_size_chk" CHECK ("byte_size" > 0 AND "byte_size" <= 1572864),
    CONSTRAINT "event_image_size_matches_chk" CHECK (octet_length("data") = "byte_size")
);

-- CreateIndex
CREATE INDEX "event_image_owner_idx" ON "event_image"("owner_id");

-- AddForeignKey
ALTER TABLE "event_image" ADD CONSTRAINT "event_image_owner_id_fkey" FOREIGN KEY ("owner_id") REFERENCES "app_user"("id") ON DELETE CASCADE ON UPDATE CASCADE;
