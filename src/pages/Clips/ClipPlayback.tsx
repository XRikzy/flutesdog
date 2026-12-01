import { useCallback } from "react";
import { VideoPlayer } from "../../components/VideoPlayer/VideoPlayer";
import type { Ivideos } from "../../constants/documents";
import classes from "./Clips.module.css";

export function ClipPlayback({ title, videoUrl, embed, poster, autoPlay = false, showDownload = true }:
  Pick<Ivideos, "title" | "videoUrl" | "embed"> & { poster?: string; autoPlay?: boolean; showDownload?: boolean }) {
  const focusPlayer = useCallback((element: HTMLVideoElement | HTMLIFrameElement | null) => {
    if (autoPlay) element?.focus({ preventScroll: true });
  }, [autoPlay]);
  if (videoUrl) return <VideoPlayer key={videoUrl} src={videoUrl} title={title} showDownload={showDownload}
    autoPlay={autoPlay} playerRef={focusPlayer} poster={poster} />;
  if (!embed) return <p className={classes.cardBody}>El video de este clip no está disponible.</p>;
  const src = autoPlay && /^https:\/\/(?:www\.)?youtube(?:-nocookie)?\.com\/embed\//.test(embed)
    ? `${embed.split("#")[0]}${embed.includes("?") ? "&" : "?"}autoplay=1`
    : embed;

  return (
    <div className={classes.iframeWrapper}>
      <iframe
        src={src}
        ref={focusPlayer}
        title={title || "Reproductor de clip"}
        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
        allowFullScreen
        className={classes.iframe}
        loading="lazy"
      />
    </div>
  );
}
