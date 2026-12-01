import { useCallback, useEffect, useRef, useState } from "react";
import { notifications } from "@mantine/notifications";
import { getScreenshotImages } from "../service/screenshot.service";
import { Images } from "../decorators/UImages";
import { uploadFileError, uploadMedia } from "../../../services/uploadMedia";

export const useAddScreenshot = () => {
  const [loading, setLoading] = useState(true);
  const [images, setImages] = useState<Images[]>([]);
  const [loadError, setLoadError] = useState(false);
  const [failedUpload, setFailedUpload] = useState<{ file: File; message: string }>();
  const [fileError, setFileError] = useState("");
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const request = useRef(0);
  const transfer = useRef(false);

  const fetchImages = useCallback(async () => {
    const current = ++request.current;
    setLoading(true);
    try {
      const data = await getScreenshotImages();
      if (!Array.isArray(data)) throw new Error("Respuesta inválida");
      if (current === request.current) {
        setImages(data);
        setLoadError(false);
      }
    } catch {
      if (current === request.current) setLoadError(true);
    } finally {
      if (current === request.current) setLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchImages();
    const invalidate = () => { request.current++; };
    return invalidate;
  }, [fetchImages]);

  const addScreenshot = async (file?: File) => {
    if (!file || transfer.current) return;
    const invalid = uploadFileError(file, "screenshot");
    setFileError(invalid || "");
    setFailedUpload(undefined);
    if (invalid) return;
    transfer.current = true;
    setUploading(true);
    setProgress(0);
    try {
      await uploadMedia(file, "screenshot", setProgress);
      setFailedUpload(undefined);
      await fetchImages();
      notifications.show({ message: "Captura subida correctamente." });
    } catch (error) {
      setFailedUpload({
        file,
        message: error instanceof Error ? error.message : "No pudimos subir la imagen.",
      });
    } finally {
      transfer.current = false;
      setUploading(false);
      setProgress(0);
    }
  };

  return { fetchImages, loading, images, loadError, addScreenshot, uploading, progress, failedUpload, fileError };
};
