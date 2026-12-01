import { AxiosScreenshot } from "../../../config/axios";
import { mediaAuthHeaders } from "../../../services/uploadMedia";
import { Images } from "../decorators/UImages";

export async function getScreenshotImages() {
  const { data } = await AxiosScreenshot.get<Images[]>("/images", { timeout: 20_000 });
  if (!Array.isArray(data)) throw new Error("Respuesta de capturas inválida");
  return data.flatMap((image) => {
    if (!image || typeof image.url !== "string" || !image.url.trim()) return [];
    return [{
      ...image,
      fileId: typeof image.fileId === "string" ? image.fileId : undefined,
      thumbnail: typeof image.thumbnail === "string" ? image.thumbnail : undefined,
      name: typeof image.name === "string" && image.name.trim() ? image.name : "Captura sin título",
    }];
  });
}

export async function deleteScreenshotImage(fileId: string) {
  await AxiosScreenshot.delete(`/images/${encodeURIComponent(fileId)}`, {
    headers: await mediaAuthHeaders(),
  });
}
