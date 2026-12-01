import { useCallback, useRef, useState, type RefCallback } from "react";
import { IconDownload } from "@tabler/icons-react";
import { motion, AnimatePresence } from "motion/react";
import { LibraryError } from "../LibraryPage";
import { IMAGEKIT_ENDPOINT, withImageKitTransform } from "../../utils/imageKit";
import classes from "./VideoPlayer.module.css";

/**
 * Descarga un video desde una URL cross-origin como blob para evitar
 * que el navegador abra una nueva pestaña en vez de descargarlo.
 */
async function downloadBlob(
  url: string,
  filename: string,
  onProgress?: (pct: number) => void
) {
  const response = await fetch(url);
  if (!response.ok || !response.body) throw new Error("Error al descargar el video");

  const contentLength = response.headers.get("content-length");
  const total = contentLength ? parseInt(contentLength, 10) : 0;
  const reader = response.body.getReader();
  const chunks: Uint8Array[] = [];
  let received = 0;

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    chunks.push(value);
    received += value.length;
    if (total > 0 && onProgress) onProgress(Math.round((received / total) * 100));
  }

  const blob = new Blob(chunks, { type: response.headers.get("content-type") || "application/octet-stream" });
  const objectUrl = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = objectUrl;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(objectUrl);
}

type VideoPlayerProps = {
  /** URL del video original */
  src: string;
  /** Título del clip (usado como nombre de archivo al descargar) */
  title: string;
  /** Si se muestran los botones de descarga */
  showDownload?: boolean;
  autoPlay?: boolean;
  poster?: string;
  playerRef?: RefCallback<HTMLVideoElement>;
};

export const VideoPlayer = ({ src, title, showDownload = true, autoPlay = false, playerRef, poster }: VideoPlayerProps) => {
  const video = useRef<HTMLVideoElement | null>(null);
  const attachVideo = useCallback((element: HTMLVideoElement | null) => {
    video.current = element;
    playerRef?.(element);
  }, [playerRef]);
  const [videoLoaded, setVideoLoaded] = useState(false);
  const [videoError, setVideoError] = useState(false);
  const [downloading, setDownloading] = useState<"compressed" | "original" | null>(null);
  const [dlProgress, setDlProgress] = useState<number>();
  const [downloadError, setDownloadError] = useState<"compressed" | "original">();

  // URLs con transformaciones de ImageKit
  const canCompress = src.startsWith(IMAGEKIT_ENDPOINT);
  const playbackUrl = withImageKitTransform(src, "q-80,f-mp4");
  const compressedDlUrl = withImageKitTransform(src, "q-60,f-mp4");
  const extension = src.split(/[?#]/, 1)[0].match(/\.(mp4|webm|mov)$/i)?.[1] ?? "mp4";
  const safeName = title.replace(/[^a-z0-9_-]/gi, "_").toLowerCase();

  const handleDownload = async (type: "compressed" | "original") => {
    if (downloading) return;
    setDownloading(type);
    setDlProgress(undefined);
    setDownloadError(undefined);
    try {
      const url = type === "compressed" ? compressedDlUrl : src;
      const filename = type === "compressed" ? `${safeName}_comprimido.mp4` : `${safeName}.${extension}`;
      await downloadBlob(url, filename, (pct) => setDlProgress(pct));
    } catch {
      setDownloadError(type);
    } finally {
      setDownloading(null);
    }
  };

  return (
    <div>
      <div className={classes.wrapper}>
        {/* Spinner mientras carga */}
        <AnimatePresence>
          {!videoLoaded && !videoError && (
            <motion.div
              className={classes.loadingOverlay}
              data-poster={poster ? true : undefined}
              initial={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.3 }}
            >
              <div className={classes.spinner} />
            </motion.div>
          )}
        </AnimatePresence>

        <video
          ref={attachVideo}
          className={classes.video}
          src={playbackUrl}
          poster={poster}
          controls
          tabIndex={0}
          aria-label={title || "Reproductor de clip"}
          autoPlay={autoPlay}
          preload="metadata"
          onError={() => setVideoError(true)}
          onLoadedMetadata={() => setVideoLoaded(true)}
          onCanPlay={() => setVideoLoaded(true)}
          onPlay={() => setVideoLoaded(true)}
          playsInline
        />
      </div>
      {videoError && (
        <LibraryError message={showDownload
          ? "No pudimos reproducir este video. También puedes descargar el original."
          : "No pudimos reproducir este video."} onRetry={() => {
          setVideoError(false);
          setVideoLoaded(false);
          video.current?.focus();
          video.current?.load();
        }} />
      )}

      {/* Botones de descarga */}
      {showDownload && src && (
        <div className={classes.actions}>
          {canCompress && (
            <motion.button
              className={`${classes.downloadBtn} ${classes.downloadBtnPrimary}`}
              onClick={() => handleDownload("compressed")}
              disabled={downloading !== null}
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.97 }}
            >
              <IconDownload size={13} />
              {downloading === "compressed"
                ? dlProgress === undefined ? "Descargando…" : `Descargando ${dlProgress}%`
                : "Descargar versión comprimida"}
            </motion.button>
          )}

          {/* Descarga original */}
          <motion.button
            className={classes.downloadBtn}
            onClick={() => handleDownload("original")}
            disabled={downloading !== null}
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.97 }}
          >
            <IconDownload size={13} />
            {downloading === "original"
              ? dlProgress === undefined ? "Descargando…" : `Descargando ${dlProgress}%`
              : "Descargar original"}
          </motion.button>
        </div>
      )}
      {downloadError && <LibraryError message="No pudimos descargar el video."
        onRetry={() => { void handleDownload(downloadError); }} />}
    </div>
  );
};
