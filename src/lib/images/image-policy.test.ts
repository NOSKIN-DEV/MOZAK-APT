import { describe, expect, it } from "vitest";
import {
  detectImageType,
  fitWithin,
  imageUrlFor,
  isImageId,
  isUploadedImageUrl,
  MAX_IMAGE_DIMENSION,
} from "./image-policy";
import { GIF_BYTES, JPEG_BYTES, PNG_BYTES, SVG_BYTES, WEBP_BYTES } from "./test-images";

const bytes = (...values: number[]) => new Uint8Array(values);
const ascii = (text: string) => new TextEncoder().encode(text);

describe("detectImageType (tipo real por los primeros bytes)", () => {
  it("reconoce JPEG, PNG y WebP", () => {
    expect(detectImageType(JPEG_BYTES)).toBe("image/jpeg");
    expect(detectImageType(PNG_BYTES)).toBe("image/png");
    expect(detectImageType(WEBP_BYTES)).toBe("image/webp");
  });

  it("rechaza GIF, SVG, HTML, otros RIFF y archivos vacíos o cortos", () => {
    expect(detectImageType(GIF_BYTES)).toBeNull();
    expect(detectImageType(SVG_BYTES)).toBeNull();
    expect(detectImageType(ascii("<!doctype html><html></html>"))).toBeNull();
    expect(detectImageType(new Uint8Array([...ascii("RIFF"), 0, 0, 0, 0, ...ascii("WAVEfmt ")]))).toBeNull();
    expect(detectImageType(new Uint8Array())).toBeNull();
    expect(detectImageType(bytes(0xff, 0xd8))).toBeNull();
    expect(detectImageType(bytes(0x89, 0x50, 0x4e, 0x47))).toBeNull();
  });
});

describe("direcciones de imágenes subidas", () => {
  const id = `img-${"a1".repeat(16)}`;

  it("arma y reconoce /api/images/<id>", () => {
    expect(isImageId(id)).toBe(true);
    expect(imageUrlFor(id)).toBe(`/api/images/${id}`);
    expect(isUploadedImageUrl(imageUrlFor(id))).toBe(true);
  });

  it("no acepta ids ni direcciones con otra forma", () => {
    for (const bad of ["img-123", `IMG-${"a1".repeat(16)}`, `img-${"g1".repeat(16)}`, `${id}x`, "../etc/passwd", ""]) {
      expect(isImageId(bad)).toBe(false);
    }
    for (const bad of [
      `/api/images/${id}/`,
      `/api/images/../${id}`,
      `https://otro.example/api/images/${id}`,
      `//otro.example/api/images/${id}`,
      `/api/images/${id}?x=1`,
      "javascript:alert(1)",
    ]) {
      expect(isUploadedImageUrl(bad)).toBe(false);
    }
  });
});

describe("fitWithin (tamaño de la foto achicada)", () => {
  it("reduce el lado mayor a 1600 px sin deformar", () => {
    expect(fitWithin(4000, 3000)).toEqual({ width: MAX_IMAGE_DIMENSION, height: 1200 });
    expect(fitWithin(3000, 4000)).toEqual({ width: 1200, height: MAX_IMAGE_DIMENSION });
  });

  it("no agranda una imagen chica", () => {
    expect(fitWithin(800, 600)).toEqual({ width: 800, height: 600 });
  });

  it("medidas inválidas dan 0 × 0", () => {
    expect(fitWithin(0, 600)).toEqual({ width: 0, height: 0 });
    expect(fitWithin(Number.NaN, 600)).toEqual({ width: 0, height: 0 });
  });
});
