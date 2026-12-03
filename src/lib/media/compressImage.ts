/**
 * Comprime imagens no navegador antes do upload (recibos e fotos do Diário de Obra),
 * reduzindo fotos de 5-10 MB para ~250-450 KB sem perder legibilidade no canteiro.
 * Arquivos não-imagem (como PDF) ou já pequenos são retornados intactos.
 */
export async function compressImageFile(
  file: File,
  options: { maxDimension?: number; quality?: number; minBytesToCompress?: number } = {}
): Promise<File> {
  const { maxDimension = 1600, quality = 0.8, minBytesToCompress = 280 * 1024 } = options;

  if (typeof window === "undefined") return file;
  if (!file.type.startsWith("image/") || file.type === "image/svg+xml") return file;
  if (file.size <= minBytesToCompress) return file;

  try {
    const bitmap = await loadImageElement(file);
    const { width, height } = calculateTargetSize(bitmap.width, bitmap.height, maxDimension);

    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d");
    if (!ctx) return file;

    ctx.drawImage(bitmap, 0, 0, width, height);

    const targetMime = file.type === "image/png" ? "image/webp" : "image/jpeg";
    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, targetMime, quality)
    );

    if (!blob || blob.size >= file.size) {
      return file;
    }

    const extension = targetMime === "image/webp" ? "webp" : "jpg";
    const baseName = file.name.replace(/\.[^.]+$/, "");
    return new File([blob], `${baseName}.${extension}`, {
      type: targetMime,
      lastModified: Date.now(),
    });
  } catch {
    return file;
  }
}

export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1).replace(".", ",")} MB`;
}

function calculateTargetSize(
  width: number,
  height: number,
  maxDimension: number
): { width: number; height: number } {
  if (width <= maxDimension && height <= maxDimension) {
    return { width, height };
  }
  const ratio = Math.min(maxDimension / width, maxDimension / height);
  return {
    width: Math.max(1, Math.round(width * ratio)),
    height: Math.max(1, Math.round(height * ratio)),
  };
}

function loadImageElement(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      resolve(img);
    };
    img.onerror = (err) => {
      URL.revokeObjectURL(url);
      reject(err);
    };
    img.src = url;
  });
}
