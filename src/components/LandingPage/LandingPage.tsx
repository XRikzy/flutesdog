import { useId, useState } from "react";
import { Anchor, Container, Image, SimpleGrid, Skeleton, Stack, Title } from "@mantine/core";
import { Link } from "react-router-dom";
import { IconArrowRight, IconPlayerPlayFilled, IconPlus } from "@tabler/icons-react";
import { Hero } from "./Hero/Hero";
import { useGetClips } from "../../hooks/Clips/useGetClips";
import { ClipShareActions } from "../ClipShareActions";
import { ClipPlayback } from "../../pages/Clips/ClipPlayback";
import { getClipThumbnail } from "../../utils/clipThumbnail";
import { useCollections } from "../../hooks/useCollections";
import { CollectionCard } from "../../pages/Collections/CollectionsPage";
import { useAddScreenshot } from "../../pages/Screenshots/hook/useAddScreenshot";
import { LibraryError } from "../LibraryPage";
import classes from "./LandingPage.module.css";

const faqs = [
  {
    q: "¿Qué encontraré aquí?",
    a: "Clips y capturas de las jugadas y los momentos graciosos que hemos compartido como amigos.",
  },
  {
    q: "¿Puedo subir clips también?",
    a: "En Clips, elige «Subir clip». Si tu sesión está cerrada, se te pedirá entrar con Google.",
  },
  {
    q: "¿Puedo comunicarme con ustedes?",
    a: "Puedes contactar con Allan en TikTok desde el enlace del encabezado.",
  },
];

function FaqItem({ q, a }: { q: string; a: string }) {
  const [open, setOpen] = useState(false);
  const answerId = useId();
  return (
    <div className={classes.faqItem}>
      <button
        type="button"
        className={classes.faqTrigger}
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-controls={answerId}
      >
        <span>{q}</span>
        <IconPlus
          size={18}
          stroke={1.5}
          aria-hidden="true"
          className={`${classes.faqIcon} ${open ? classes.faqIconOpen : ""}`}
        />
      </button>
      <p hidden={!open} id={answerId} className={classes.faqAnswer}>{a}</p>
    </div>
  );
}

export const LandingPage = () => {
  const { data: clips, loading, error: clipError, refetch, refreshing: refreshingClips } = useGetClips();
  const { data: collections, error: collectionError, reload, refreshing } = useCollections();
  const featured = collections?.items.find((item) => item.id === collections.featuredId);
  const { images, loadError, fetchImages, loading: loadingImages } = useAddScreenshot();
  const recentImages = images.filter((image) => image.url).sort(
    (a, b) => (Date.parse(String(b.createdAt)) || 0) - (Date.parse(String(a.createdAt)) || 0),
  );
  const latestImage = recentImages[0];
  const [playingRecentId, setPlayingRecentId] = useState<string>();

  const recentClips = [...clips]
    .sort((a, b) => {
      const da = Date.parse(a.createdAt || "") || 0;
      const db = Date.parse(b.createdAt || "") || 0;
      return da !== db ? db - da : b.id.localeCompare(a.id);
    });
  const [latestClip, ...moreClips] = recentClips;

  return (
    <Container size={1194} className={classes.home}>
      <Hero />
      <section className={classes.mediaWindow} aria-labelledby="latest-clip">
        <div className={classes.windowBar}>
          <Title order={2} id="latest-clip" className={classes.sectionTitle}>Último clip</Title>
          <Anchor component={Link} to="/clips">Ver todos los clips <IconArrowRight size={18} stroke={1.5} aria-hidden="true" /></Anchor>
        </div>
        {clipError && <LibraryError message={clipError} onRetry={refetch} retrying={refreshingClips} />}
        {latestClip ? (
          <article className={classes.latestClipWrapper}>
            <header className={classes.clipInfo}>
              <div className={classes.clipHeading}>
                <h3 className={classes.clipTitle}>{latestClip.title}</h3>
                {latestClip.tag.length > 0 && (
                  <ul className={classes.tagsRow} aria-label="Etiquetas">
                    {latestClip.tag.map((tag, index) => <li key={index} className={classes.tag}>{tag}</li>)}
                  </ul>
                )}
              </div>
              <ClipShareActions id={latestClip.id} />
            </header>
            <div className={classes.latestPlayer}>
              <ClipPlayback {...latestClip} poster={getClipThumbnail(latestClip)} />
            </div>
          </article>
        ) : !clipError && (loading
          ? <Skeleton className={classes.mediaSkeleton} radius={8} animate={false} role="status" aria-label="Cargando el último clip" />
          : <p className={classes.empty}>Aún no hay clips</p>)}
      </section>

      {moreClips.length > 0 && (
        <section className={classes.chapter} aria-labelledby="recent-clips">
          <div className={classes.sectionHeader}>
            <Title order={2} id="recent-clips" className={classes.sectionTitle}>Clips recientes</Title>
            <Anchor component={Link} to="/clips">Ver todos los clips <IconArrowRight size={18} stroke={1.5} aria-hidden="true" /></Anchor>
          </div>
          <SimpleGrid cols={{ base: 1, xs: 2, lg: 3 }} spacing="lg">
            {moreClips.slice(0, 3).map((clip) => {
              const title = clip.title || "Clip";
              const poster = getClipThumbnail(clip);
              return (
                <article key={clip.id} className={classes.clipTile}>
                  {playingRecentId === clip.id || (!clip.videoUrl && !clip.embed) ? (
                    <ClipPlayback title={title} videoUrl={clip.videoUrl} embed={clip.embed} autoPlay showDownload={false} />
                  ) : (
                    <button type="button" className={classes.clipPreview} aria-label={`Reproducir ${title}`}
                      onClick={() => setPlayingRecentId(clip.id)}>
                      {poster && (
                        <img key={poster} src={poster} alt="" loading="lazy"
                          onError={(event) => { event.currentTarget.hidden = true; }} />
                      )}
                      <span className={classes.playControl}>
                        <IconPlayerPlayFilled aria-hidden="true" size={18} />
                      </span>
                    </button>
                  )}
                  <h3><Link to={`/clips/${encodeURIComponent(clip.id)}`}>{title}</Link></h3>
                  {clip.tag.length > 0 && <p>{clip.tag.slice(0, 3).join(" · ")}</p>}
                </article>
              );
            })}
          </SimpleGrid>
        </section>
      )}

      {(featured || collectionError || latestImage?.url || loadError) && (
        <SimpleGrid cols={{ base: 1, lg: (featured || collectionError) && (latestImage?.url || loadError) ? 2 : 1 }}
          spacing="lg" className={classes.chapter}>
          {(featured || collectionError) && (
            <Stack component="section" className={classes.featurePanel} aria-label="Colección destacada">
              <Title order={2} className={classes.sectionTitle}>Colección destacada</Title>
              {collectionError && <LibraryError message="No pudimos cargar la colección destacada." onRetry={reload} retrying={refreshing} />}
              {featured && <CollectionCard item={featured} images={recentImages} />}
              <Anchor component={Link} to="/colecciones">Ver todas las colecciones</Anchor>
            </Stack>
          )}
          {(latestImage?.url || loadError) && (
            <Stack component="section" className={classes.capturePanel} aria-label="Última captura">
              <Title order={2} className={classes.sectionTitle}>Última captura</Title>
              {loadError && <LibraryError message="No pudimos cargar las capturas." onRetry={fetchImages} retrying={loadingImages} />}
              {latestImage?.url && <a href={latestImage.url} target="_blank" rel="noreferrer">
                <Image src={latestImage.thumbnail || latestImage.url} alt={latestImage.name} loading="lazy" radius="md" mah={360} fit="contain" />
              </a>}
              <Anchor component={Link} to="/screenshots">Ver todas las capturas</Anchor>
            </Stack>
          )}
        </SimpleGrid>
      )}

      <section className={classes.faqSection} aria-labelledby="faq-title">
        <Title order={2} id="faq-title" className={classes.sectionTitle} mb={16}>Preguntas frecuentes</Title>
        {faqs.map((faq) => <FaqItem key={faq.q} q={faq.q} a={faq.a} />)}
      </section>
      <footer className={classes.footer}>
        <Link to="/" className={classes.footerBrand}>Perro Flautas</Link>
        <nav aria-label="Biblioteca">
          <Link to="/clips">Clips</Link>
          <Link to="/screenshots">Capturas</Link>
          <Link to="/colecciones">Colecciones</Link>
        </nav>
      </footer>
    </Container>
  );
};
