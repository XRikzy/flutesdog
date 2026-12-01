import { useState } from "react";
import { Modal, SimpleGrid, Skeleton, VisuallyHidden } from "@mantine/core";
import { IconChevronLeft, IconChevronRight, IconPhoto } from "@tabler/icons-react";
import type { Images } from "./decorators/UImages";
import { LibraryEmpty, LibraryError } from "../../components/LibraryPage";
import library from "../../components/LibraryPage.module.css";
import classes from "./Screenshots.module.css";

export function ScreenshotGallery({
  images, loading, emptyTitle = "Aún no hay capturas",
  emptyMessage = "Ninguna captura coincide con la búsqueda o los filtros.",
}: { images: Images[]; loading: boolean; emptyTitle?: string; emptyMessage?: string }) {
  const [selection, setSelection] = useState<{ id: string; direction: -1 | 0 | 1 }>();
  const selectedId = selection?.id;
  const index = selectedId ? images.findIndex((image) => (image.fileId || image.url) === selectedId) : -1;
  const selected = images[index];
  const move = (direction: -1 | 1) => {
    setSelection((current) => {
      const currentIndex = images.findIndex((image) => (image.fileId || image.url) === current?.id);
      const next = images[(currentIndex + direction + images.length) % images.length];
      const id = next?.fileId || next?.url;
      return id ? { id, direction } : current;
    });
  };

  return (
    <div>
      {loading ? (
        <SimpleGrid cols={{ base: 1, sm: 2, lg: 3 }} spacing="lg">
          {Array.from({ length: 6 }).map((_, i) => (
            <Skeleton key={i} height={260} radius="md" />
          ))}
        </SimpleGrid>
      ) : images.length === 0 ? (
        <LibraryEmpty icon={<IconPhoto size={24} stroke={1.6} />} title={emptyTitle} description={emptyMessage} />
      ) : (
        <SimpleGrid cols={{ base: 1, sm: 2, lg: 3 }} spacing="lg">
          {images.map(({ fileId, url, thumbnail, name }) => (
            <button
              type="button"
              key={fileId || url}
              className={`${library.card} ${classes.imageCard}`}
              onClick={() => {
                const id = fileId || url;
                if (id) setSelection({ id, direction: 0 });
              }}
              aria-label={`Ver captura: ${name}`}
            >
              <img
                src={thumbnail || url}
                alt=""
                className={classes.image}
                loading="lazy"
                onError={(event) => {
                  const image = event.currentTarget;
                  if (thumbnail && url && image.getAttribute("src") === thumbnail && thumbnail !== url) image.src = url;
                  else image.style.visibility = "hidden";
                }}
              />
              <div className={library.cardBody}>
                <span className={library.cardTitle}>{name}</span>
              </div>
            </button>
          ))}
        </SimpleGrid>
      )}

      <Modal
        opened={Boolean(selected)}
        onClose={() => setSelection(undefined)}
        title="Visor de capturas"
        closeButtonProps={{ "aria-label": "Cerrar visor" }}
        size="xl"
        xOffset={8}
        centered
        classNames={{ body: classes.lightboxBody, close: classes.lightboxClose }}
        onKeyDown={(event) => {
          if (images.length < 2 || !selected) return;
          if (event.key === "ArrowLeft") move(-1);
          else if (event.key === "ArrowRight") move(1);
          else return;
          event.preventDefault();
        }}
      >
        {selected && (
          <div>
            <CaptureImage key={selectedId} image={selected} direction={selection?.direction ?? 0} />
            <div className={classes.lightboxControls}>
              <button type="button" className={classes.lightboxNav} onClick={() => move(-1)}
                aria-label="Imagen anterior" disabled={images.length < 2}>
                <IconChevronLeft size={24} aria-hidden="true" />
              </button>
              <p className={classes.lightboxCounter} role="status">
                <VisuallyHidden>Captura {selected.name}, </VisuallyHidden>{index + 1} de {images.length}
              </p>
              <button type="button" className={classes.lightboxNav} onClick={() => move(1)}
                aria-label="Siguiente imagen" disabled={images.length < 2}>
                <IconChevronRight size={24} aria-hidden="true" />
              </button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}

function CaptureImage({ image, direction }: { image: Images; direction: -1 | 0 | 1 }) {
  const [failed, setFailed] = useState(false);
  const [ready, setReady] = useState(false);
  const [attempt, setAttempt] = useState(0);

  return (
    <div className={classes.lightboxFrame} data-error={failed || undefined}>
      {failed ? (
        <LibraryError message="No pudimos mostrar esta captura." onRetry={() => {
          setFailed(false);
          setReady(false);
          setAttempt((value) => value + 1);
        }} />
      ) : (
        <img key={attempt} className={classes.lightboxImage} src={image.url} alt={image.name}
          data-direction={ready && direction ? direction : undefined}
          onLoad={() => setReady(true)}
          onError={() => setFailed(true)} />
      )}
    </div>
  );
}
