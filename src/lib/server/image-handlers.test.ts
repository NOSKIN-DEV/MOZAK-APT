import { describe, expect, it } from "vitest";
import { imageUrlFor, isUploadedImageUrl, MAX_IMAGE_BYTES, MAX_IMAGES_PER_CREATOR } from "@/lib/images/image-policy";
import { GIF_BYTES, JPEG_BYTES, PNG_BYTES, SVG_BYTES, WEBP_BYTES } from "@/lib/images/test-images";
import { createAdminHandlers } from "./admin-handlers";
import { createAuthHandlers } from "./auth-handlers";
import { createCreatorHandlers } from "./creator-handlers";
import { createImageHandlers } from "./image-handlers";
import { createTestWorld, FULL_CHECKLIST, TEST_PASSWORD, validEventInput } from "./test-support";

/**
 * Pruebas de la subida de imágenes (Etapa 17): quién puede subir, qué formatos
 * y tamaños se aceptan, cómo se sirve la imagen y cómo la usa un evento.
 */
const ORIGIN = "http://mozak.test";

// Las pruebas leen campos de respuestas con formas distintas (data, error, code, issues).
// eslint-disable-next-line @typescript-eslint/no-explicit-any -- cuerpo JSON de forma variable, solo en pruebas
async function bodyOf(response: Response): Promise<any> {
  return response.json();
}

/** Arma el cuerpo multipart como lo enviaría un navegador, con su largo declarado. */
async function uploadRequest(
  parts: { bytes?: Uint8Array; type?: string; field?: string } = {},
  options: { cookie?: string; headers?: Record<string, string>; omitLength?: boolean } = {},
): Promise<Request> {
  const form = new FormData();
  if (parts.bytes) {
    form.append(parts.field ?? "file", new Blob([new Uint8Array(parts.bytes)], { type: parts.type ?? "image/png" }), "foto.png");
  } else {
    form.append("otro", "valor");
  }
  const encoded = new Response(form);
  const body = new Uint8Array(await encoded.arrayBuffer());
  const headers: Record<string, string> = {
    host: "mozak.test",
    "content-type": encoded.headers.get("content-type") ?? "",
    ...(options.omitLength ? {} : { "content-length": String(body.byteLength) }),
    ...options.headers,
  };
  if (options.cookie) headers.cookie = options.cookie;
  return new Request(`${ORIGIN}/api/creator/images`, { method: "POST", headers, body });
}

async function setup() {
  const world = await createTestWorld();
  const auth = createAuthHandlers(world.services);
  const images = createImageHandlers(world.services);
  const creator = createCreatorHandlers(world.services);
  const admin = createAdminHandlers(world.services);

  async function login(user: { email: string }): Promise<string> {
    const response = await auth.login(
      new Request(`${ORIGIN}/api/auth/login`, {
        method: "POST",
        headers: { host: "mozak.test", "content-type": "application/json" },
        body: JSON.stringify({ email: user.email, password: TEST_PASSWORD }),
      }),
    );
    expect(response.status).toBe(200);
    return (response.headers.get("set-cookie") ?? "").split(";")[0] ?? "";
  }
  return { world, images, creator, admin, login };
}

describe("POST /api/creator/images", () => {
  it("un creador sube un PNG y recibe la dirección interna; la imagen se sirve igual, con caché y nosniff", async () => {
    const { world, images, login } = await setup();
    const cookie = await login(world.creatorA);

    const response = await images.upload(await uploadRequest({ bytes: PNG_BYTES }, { cookie }));
    expect(response.status).toBe(201);
    const { data } = await bodyOf(response);
    expect(isUploadedImageUrl(data.url)).toBe(true);
    expect(data.url).toBe(imageUrlFor(data.id));
    expect(data).toMatchObject({ contentType: "image/png", byteSize: PNG_BYTES.byteLength });
    expect(world.store.images).toHaveLength(1);
    expect(world.store.images[0]?.ownerId).toBe(world.creatorA.id);

    const served = await images.get(new Request(`${ORIGIN}${data.url}`), data.id);
    expect(served.status).toBe(200);
    expect(served.headers.get("content-type")).toBe("image/png");
    expect(served.headers.get("x-content-type-options")).toBe("nosniff");
    expect(served.headers.get("cache-control")).toContain("immutable");
    expect(new Uint8Array(await served.arrayBuffer())).toEqual(PNG_BYTES);
  });

  it("acepta JPEG y WebP, y decide el tipo por los bytes aunque el navegador declare otro", async () => {
    const { world, images, login } = await setup();
    const cookie = await login(world.creatorA);

    const jpeg = await bodyOf(await images.upload(await uploadRequest({ bytes: JPEG_BYTES, type: "image/png" }, { cookie })));
    expect(jpeg.data.contentType).toBe("image/jpeg");
    const webp = await bodyOf(await images.upload(await uploadRequest({ bytes: WEBP_BYTES, type: "application/octet-stream" }, { cookie })));
    expect(webp.data.contentType).toBe("image/webp");
  });

  it("rechaza GIF y SVG aunque digan ser PNG (415) y no guarda nada", async () => {
    const { world, images, login } = await setup();
    const cookie = await login(world.creatorA);

    for (const bytes of [GIF_BYTES, SVG_BYTES]) {
      const response = await images.upload(await uploadRequest({ bytes, type: "image/png" }, { cookie }));
      expect(response.status).toBe(415);
      expect((await bodyOf(response)).error).toMatch(/JPG, PNG o WebP/);
    }
    expect(world.store.images).toHaveLength(0);
  });

  it("exige sesión de creador: sin sesión 401, administrador 403", async () => {
    const { world, images, login } = await setup();
    expect((await images.upload(await uploadRequest({ bytes: PNG_BYTES }))).status).toBe(401);
    const adminCookie = await login(world.admin);
    expect((await images.upload(await uploadRequest({ bytes: PNG_BYTES }, { cookie: adminCookie }))).status).toBe(403);
    expect(world.store.images).toHaveLength(0);
  });

  it("bloquea una subida desde otro sitio (CSRF)", async () => {
    const { world, images, login } = await setup();
    const cookie = await login(world.creatorA);
    const response = await images.upload(
      await uploadRequest({ bytes: PNG_BYTES }, { cookie, headers: { origin: "https://sitio-malicioso.example" } }),
    );
    expect(response.status).toBe(403);
    expect(world.store.images).toHaveLength(0);
  });

  it("rechaza lo que no es multipart (415), sin largo declarado (411), demasiado grande (413) o sin archivo (400)", async () => {
    const { world, images, login } = await setup();
    const cookie = await login(world.creatorA);

    const asJson = new Request(`${ORIGIN}/api/creator/images`, {
      method: "POST",
      headers: { host: "mozak.test", cookie, "content-type": "application/json", "content-length": "2" },
      body: "{}",
    });
    expect((await images.upload(asJson)).status).toBe(415);
    expect((await images.upload(await uploadRequest({ bytes: PNG_BYTES }, { cookie, omitLength: true }))).status).toBe(411);
    expect(
      (await images.upload(await uploadRequest({ bytes: PNG_BYTES }, { cookie, headers: { "content-length": String(MAX_IMAGE_BYTES * 2) } })))
        .status,
    ).toBe(413);

    const big = new Uint8Array(MAX_IMAGE_BYTES + 1);
    big.set(PNG_BYTES);
    expect((await images.upload(await uploadRequest({ bytes: big }, { cookie }))).status).toBe(413);

    expect((await images.upload(await uploadRequest({}, { cookie }))).status).toBe(400);
    expect((await images.upload(await uploadRequest({ bytes: PNG_BYTES, field: "imagen" }, { cookie }))).status).toBe(400);
    expect(world.store.images).toHaveLength(0);
  });

  it(`limita a ${MAX_IMAGES_PER_CREATOR} imágenes por creador (409), sin afectar a otro creador`, async () => {
    const { world, images, login } = await setup();
    for (let index = 0; index < MAX_IMAGES_PER_CREATOR; index++) {
      world.store.images.push({
        id: `img-${index.toString(16).padStart(32, "0")}`,
        ownerId: world.creatorA.id,
        contentType: "image/png",
        byteSize: PNG_BYTES.byteLength,
        data: new Uint8Array(PNG_BYTES),
        createdAt: new Date().toISOString(),
      });
    }

    const full = await images.upload(await uploadRequest({ bytes: PNG_BYTES }, { cookie: await login(world.creatorA) }));
    expect(full.status).toBe(409);
    expect((await bodyOf(full)).code).toBe("IMAGE_LIMIT");

    const other = await images.upload(await uploadRequest({ bytes: PNG_BYTES }, { cookie: await login(world.creatorB) }));
    expect(other.status).toBe(201);
  });
});

describe("GET /api/images/[id]", () => {
  it("responde 404 si la imagen no existe o el id no tiene la forma esperada", async () => {
    const { images } = await setup();
    for (const id of [`img-${"0".repeat(32)}`, "../../etc/passwd", "img-123", ""]) {
      const response = await images.get(new Request(`${ORIGIN}/api/images/x`), id);
      expect(response.status).toBe(404);
    }
  });
});

describe("evento con imagen subida", () => {
  it("el formulario puede guardar la dirección interna en imagen y afiche; se siguen aceptando direcciones web", async () => {
    const { world, images, creator, login } = await setup();
    const cookie = await login(world.creatorA);
    const uploaded = (await bodyOf(await images.upload(await uploadRequest({ bytes: JPEG_BYTES }, { cookie })))).data;

    const create = (body: unknown) =>
      creator.create(
        new Request(`${ORIGIN}/api/creator/events`, {
          method: "POST",
          headers: { host: "mozak.test", cookie, "content-type": "application/json" },
          body: JSON.stringify(body),
        }),
      );

    const withUpload = await create(validEventInput({ imageUrl: uploaded.url, posterImageUrl: uploaded.url }));
    expect(withUpload.status).toBe(201);
    expect((await bodyOf(withUpload)).data).toMatchObject({ imageUrl: uploaded.url, posterImageUrl: uploaded.url });

    const withWebUrl = await create(validEventInput({ imageUrl: "https://organizador.example.com/foto.jpg" }));
    expect(withWebUrl.status).toBe(201);
  });

  it("un evento con imagen y afiche subidos se envía a revisión, se aprueba y queda publicado con su imagen", async () => {
    const { world, images, creator, admin, login } = await setup();
    const creatorCookie = await login(world.creatorA);
    const uploaded = (await bodyOf(await images.upload(await uploadRequest({ bytes: JPEG_BYTES }, { cookie: creatorCookie })))).data;

    const json = (cookie: string, path: string, body: unknown) =>
      new Request(`${ORIGIN}${path}`, {
        method: "POST",
        headers: { host: "mozak.test", cookie, "content-type": "application/json" },
        body: JSON.stringify(body),
      });

    const created = await creator.create(
      json(creatorCookie, "/api/creator/events", validEventInput({ imageUrl: uploaded.url, posterImageUrl: uploaded.url })),
    );
    expect(created.status).toBe(201);
    const draft = (await bodyOf(created)).data;

    const submitted = await creator.submit(json(creatorCookie, "/x", { acceptsContentPolicy: true }), draft.id);
    expect(submitted.status).toBe(200);

    const adminCookie = await login(world.admin);
    const approved = await admin.approve(json(adminCookie, "/x", { checklist: FULL_CHECKLIST }), draft.id);
    expect(approved.status).toBe(200);
    expect((await bodyOf(approved)).data).toMatchObject({
      status: "PUBLISHED",
      imageUrl: uploaded.url,
      posterImageUrl: uploaded.url,
    });
  });

  it("rechaza direcciones que no son una imagen subida ni http(s)", async () => {
    const { world, creator, login } = await setup();
    const cookie = await login(world.creatorA);
    for (const imageUrl of ["javascript:alert(1)", "/api/images/../admin", "/api/creator/events", "data:image/png;base64,AAAA"]) {
      const response = await creator.create(
        new Request(`${ORIGIN}/api/creator/events`, {
          method: "POST",
          headers: { host: "mozak.test", cookie, "content-type": "application/json" },
          body: JSON.stringify(validEventInput({ imageUrl })),
        }),
      );
      expect(response.status).toBe(400);
      expect((await bodyOf(response)).issues.some((issue: { path: string }) => issue.path === "imageUrl")).toBe(true);
    }
  });
});
