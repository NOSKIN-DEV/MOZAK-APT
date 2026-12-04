/**
 * Bytes de ejemplo para las pruebas de imágenes (Etapa 17); no es código de
 * producción. Solo llevan la firma de cada formato: el servidor no decodifica
 * la imagen, solo revisa su tipo real y su tamaño.
 */
const ascii = (text: string) => new TextEncoder().encode(text);

export const PNG_BYTES = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00, 0x00, 0x0d]);
export const JPEG_BYTES = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46, 0x49, 0x46]);
export const WEBP_BYTES = new Uint8Array([...ascii("RIFF"), 0x24, 0x00, 0x00, 0x00, ...ascii("WEBPVP8 ")]);
export const GIF_BYTES = ascii("GIF89a\x01\x00\x01\x00");
export const SVG_BYTES = ascii('<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script></svg>');
