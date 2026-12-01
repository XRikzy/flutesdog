import axios from "axios";
import { AxiosScreenshot } from "../config/axios";
import { auth } from "../webservice/firebase";

export const IMAGE_ACCEPT = "image/jpeg,image/png,image/webp";
export const VIDEO_ACCEPT = "video/mp4,video/quicktime,video/webm";
type UploadKind = "clip" | "screenshot" | "collection-cover" | "clip-thumbnail";
export const UPLOAD_LIMITS_MIB: Record<UploadKind, number> = {
  clip: 240, screenshot: 20, "collection-cover": 10, "clip-thumbnail": 10,
};

export function uploadFileError(file: File, kind: UploadKind) {
  if (!file.size) return "El archivo está vacío. Elige otro archivo.";
  const types = kind === "clip" ? VIDEO_ACCEPT : IMAGE_ACCEPT;
  if (!types.split(",").includes(file.type)) {
    return kind === "clip" ? "Elige un video MP4, MOV o WebM." : "Elige una imagen JPG, PNG o WebP.";
  }
  // Las capturas JPG y PNG pueden quedar por debajo del límite tras la compresión.
  if (kind === "screenshot" && (file.type === "image/jpeg" || file.type === "image/png")) return;
  return uploadSizeError(file, kind);
}

function uploadSizeError(file: File, kind: UploadKind) {
  const max = UPLOAD_LIMITS_MIB[kind];
  if (file.size > max * 1024 * 1024) return `El archivo supera el máximo de ${max} MiB. Elige uno más pequeño.`;
}

export async function mediaAuthHeaders() {
  const user = auth.currentUser;
  if (!user) throw new Error("Inicia sesión con Google para continuar.");
  return { Authorization: `Bearer ${await user.getIdToken()}` };
}

async function isStaticPng(file: File) {
  const png = new DataView(await file.arrayBuffer());
  // An animated PNG has an acTL chunk before the first IDAT chunk.
  for (let offset = 8; offset + 12 <= png.byteLength;) {
    const chunkType = png.getUint32(offset + 4);
    if (chunkType === 0x6163544c) return false; // acTL
    if (chunkType === 0x49444154) return true; // IDAT
    offset += 12 + png.getUint32(offset);
  }
  return false;
}

async function compressScreenshot(file: File): Promise<File> {
  if (file.type !== "image/jpeg" && file.type !== "image/png") return file;

  try {
    if (file.type === "image/png" && !await isStaticPng(file)) return file;

    const image = await createImageBitmap(file);
    const canvas = document.createElement("canvas");
    try {
      canvas.width = image.width;
      canvas.height = image.height;
      const context = canvas.getContext("2d");
      if (!context) return file;
      context.drawImage(image, 0, 0);
    } finally {
      image.close();
    }

    const webp = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/webp", 0.85));
    if (!webp || webp.type !== "image/webp" || !webp.size || webp.size >= file.size) return file;

    const name = `${file.name.replace(/\.[^.]+$/, "")}.webp`;
    return new File([webp], name, { type: webp.type, lastModified: file.lastModified });
  } catch {
    return file;
  }
}

export async function uploadMedia(
  file: File,
  kind: UploadKind,
  onProgress: (percent: number) => void,
  signal?: AbortSignal,
) {
  const fileError = uploadFileError(file, kind);
  if (fileError) throw new Error(fileError);
  const headers = await mediaAuthHeaders();
  const uploadFile = kind !== "clip" ? await compressScreenshot(file) : file;
  const sizeError = uploadSizeError(uploadFile, kind);
  if (sizeError) throw new Error(sizeError);
  const { data } = await AxiosScreenshot.post<{ uploadUrl: string; url: string }>("/uploads", {
    kind,
    name: uploadFile.name,
    contentType: uploadFile.type,
    size: uploadFile.size,
  }, { headers, signal, timeout: 20_000 }).catch((error: unknown) => {
    if (axios.isCancel(error)) throw error;
    if (!axios.isAxiosError(error)) throw error;
    const status = error.response?.status;
    if (status === 401 || status === 403) throw new Error("No se pudo autorizar la subida. Comprueba tu sesión de Google.");
    if (status === 429) throw new Error("Hay demasiadas solicitudes. Espera un momento antes de reintentar.");
    if (status === 400 || status === 413 || status === 415) throw new Error("El servidor rechazó el archivo. Comprueba el formato y el tamaño.");
    throw new Error("No pudimos preparar la subida. Comprueba tu conexión y vuelve a intentarlo.");
  });
  if (typeof data?.url !== "string" || !data.url || typeof data.uploadUrl !== "string" || !data.uploadUrl) {
    throw new Error("No pudimos preparar la subida. Vuelve a intentarlo en unos minutos.");
  }

  try {
    await axios.put(data.uploadUrl, uploadFile, {
      headers: { "Content-Type": uploadFile.type },
      signal,
      onUploadProgress: ({ loaded }) => onProgress(Math.min(100, Math.round(loaded / uploadFile.size * 100))),
    });
  } catch (error) {
    if (axios.isCancel(error)) throw error;
    if (axios.isAxiosError(error)) {
      throw new Error("No pudimos transferir el archivo. Comprueba tu conexión y vuelve a intentarlo.");
    }
    throw error;
  }
  return data.url;
}
