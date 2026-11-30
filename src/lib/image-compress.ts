"use client";

const MAX_DIMENSION = 1920;
const MAX_IMAGE_BYTES = 5 * 1024 * 1024; // 5 MB

/**
 * Compresses an image file client-side using Canvas before uploading to Cloudinary.
 * Enforces <= 5 MB per image. Non-image files (e.g. video) are validated by size only.
 */
export async function compressImageIfNeeded(file: File): Promise<File> {
  if (!file.type.startsWith("image/")) {
    if (file.size > MAX_IMAGE_BYTES) {
      throw new Error(`Tệp "${file.name}" vượt quá giới hạn 5 MB.`);
    }
    return file;
  }

  // Skip compression for GIFs to preserve animation
  if (file.type === "image/gif") {
    if (file.size > MAX_IMAGE_BYTES) {
      throw new Error(`Ảnh GIF "${file.name}" vượt quá giới hạn 5 MB.`);
    }
    return file;
  }

  const bitmap = await createImageBitmap(file);
  let { width, height } = bitmap;

  if (width > MAX_DIMENSION || height > MAX_DIMENSION) {
    const ratio = Math.min(MAX_DIMENSION / width, MAX_DIMENSION / height);
    width = Math.round(width * ratio);
    height = Math.round(height * ratio);
  }

  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    bitmap.close();
    return file;
  }

  ctx.drawImage(bitmap, 0, 0, width, height);
  bitmap.close();

  const qualitySteps = [0.84, 0.72, 0.6];
  for (const quality of qualitySteps) {
    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, "image/jpeg", quality)
    );
    if (blob && blob.size <= MAX_IMAGE_BYTES) {
      const baseName = file.name.replace(/\.[^.]+$/, "");
      return new File([blob], `${baseName}.jpg`, { type: "image/jpeg" });
    }
  }

  throw new Error(
    `Ảnh "${file.name}" sau khi nén vẫn vượt quá 5 MB. Vui lòng chọn ảnh nhỏ hơn.`
  );
}
