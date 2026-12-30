export interface DetectedImageFormat {
  readonly mime: "image/jpeg" | "image/png" | "image/webp" | "image/gif";
  readonly ext: "jpg" | "png" | "webp" | "gif";
}

/**
 * Validates an uploaded/downloaded image buffer by inspecting magic bytes
 * instead of relying solely on HTTP Content-Type headers (e.g. Telegram returns
 * application/octet-stream for valid JPEG files).
 */
export function detectImageFormat(buffer: Buffer): DetectedImageFormat | null {
  if (buffer.byteLength < 12) return null;

  // JPEG: FF D8 FF
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return { mime: "image/jpeg", ext: "jpg" };
  }

  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47
  ) {
    return { mime: "image/png", ext: "png" };
  }

  // WEBP: RIFF....WEBP
  if (
    buffer.subarray(0, 4).toString("ascii") === "RIFF" &&
    buffer.subarray(8, 12).toString("ascii") === "WEBP"
  ) {
    return { mime: "image/webp", ext: "webp" };
  }

  // GIF: GIF87a / GIF89a
  if (buffer.subarray(0, 3).toString("ascii") === "GIF") {
    return { mime: "image/gif", ext: "gif" };
  }

  return null;
}
