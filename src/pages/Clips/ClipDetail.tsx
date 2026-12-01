import { useEffect, useState } from "react";
import { Button, Container, Skeleton, Stack, Title } from "@mantine/core";
import { IconArrowLeft, IconCalendar, IconTag } from "@tabler/icons-react";
import { Link, useParams } from "react-router-dom";
import { ClipShareActions } from "../../components/ClipShareActions";
import type { Ivideos } from "../../constants/documents";
import { getClipById } from "../../services/getClips";
import { getClipThumbnail } from "../../utils/clipThumbnail";
import { ClipPlayback } from "./ClipPlayback";
import classes from "./ClipDetail.module.css";
import { LibraryError } from "../../components/LibraryPage";

const dateFormat = new Intl.DateTimeFormat("es", { dateStyle: "long" });

export function ClipDetail() {
  const { clipId = "" } = useParams();
  const [clip, setClip] = useState<Ivideos | null>();
  const [failed, setFailed] = useState(false);
  const [request, setRequest] = useState(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    setLoading(true);
    getClipById(clipId).then(
      (result) => { if (active) { setClip(result); setFailed(false); } },
      () => { if (active) setFailed(true); },
    ).finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [clipId, request]);

  useEffect(() => {
    if (!clip) return;
    const previousTitle = document.title;
    document.title = `${clip.title || "Clip"} | Perro Flautas`;
    return () => { document.title = previousTitle; };
  }, [clip]);

  const timestamp = Date.parse(clip?.createdAt || "");
  const published = Number.isFinite(timestamp) ? new Date(timestamp) : undefined;

  return (
    <Container size={1194} className={classes.page}>
      <Stack className={classes.content} align="stretch">
        <div>
          <Button component={Link} to="/clips" variant="subtle" className={classes.back}
            leftSection={<IconArrowLeft size={18} aria-hidden="true" />}>
            Volver a clips
          </Button>
        </div>
        {failed ? (
          <LibraryError message="No pudimos cargar el clip." retrying={loading}
            onRetry={() => setRequest((value) => value + 1)} />
        ) : clip === undefined ? (
          <div className={classes.loading} role="status" aria-label="Cargando clip">
            <Skeleton height={42} width="min(75%, 24rem)" radius="sm" />
            <div className={classes.layout}><Skeleton className={classes.screenSkeleton} radius="md" /></div>
          </div>
        ) : clip === null ? (
          <div className={classes.empty}>
            <Title order={1} className={classes.title}>Clip no encontrado</Title>
            <p>Vuelve a Clips para seguir explorando la biblioteca.</p>
          </div>
        ) : (
          <>
            <Title order={1} className={classes.title}>{clip.title || "Clip"}</Title>
            <div className={classes.layout}>
              <div className={classes.player}>
                <ClipPlayback {...clip} poster={getClipThumbnail(clip)} />
              </div>
              <aside className={classes.details} aria-label="Detalles del clip">
                {published && (
                  <div className={classes.metadata}>
                    <IconCalendar size={18} aria-hidden="true" />
                    <div>
                      <h2>Publicado</h2>
                      <time dateTime={published.toISOString()}>{dateFormat.format(published)}</time>
                    </div>
                  </div>
                )}
                {clip.tag.length > 0 && (
                  <div className={classes.metadata}>
                    <IconTag size={18} aria-hidden="true" />
                    <div>
                      <h2>Etiquetas</h2>
                      <ul className={classes.tags}>
                        {clip.tag.map((tag, index) => <li key={index}>{tag}</li>)}
                      </ul>
                    </div>
                  </div>
                )}
                <div className={classes.share}>
                  <ClipShareActions id={clip.id} showDetailsLink={false} />
                </div>
              </aside>
            </div>
          </>
        )}
      </Stack>
    </Container>
  );
}
