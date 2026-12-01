import { useState } from "react";
import { Anchor, Badge, Modal, SimpleGrid, Skeleton, Stack, Text, Title } from "@mantine/core";
import { IconFolder, IconPlus, IconVideoOff } from "@tabler/icons-react";
import { Link, useNavigate, useOutletContext, useParams } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import { useCollections } from "../../hooks/useCollections";
import { useGetClips } from "../../hooks/Clips/useGetClips";
import { LibraryEmpty, LibraryError, LibraryPage } from "../../components/LibraryPage";
import library from "../../components/LibraryPage.module.css";
import { ClipsGrid } from "../Clips/ClipsGrid";
import { ScreenshotGallery } from "../Screenshots/ScreenshotGallery";
import { useAddScreenshot } from "../Screenshots/hook/useAddScreenshot";
import type { Images } from "../Screenshots/decorators/UImages";
import type { MediaCollection } from "../../services/collections";
import { CollectionCover, collectionCoverSources } from "./CollectionCover";
import { CollectionEditor } from "./CollectionEditor";
import classes from "./Collections.module.css";
import type { AccountOutlet } from "../Home";

export function CollectionCard({ item, featured, images }: { item: MediaCollection; featured?: boolean; images: Images[] }) {
  return (
    <Link className={`${library.card} ${classes.card}`} to={`/colecciones/${encodeURIComponent(item.id)}`}>
      <div className={classes.cardCover}>
        <CollectionCover sources={collectionCoverSources(item, images)} />
        {featured && <Badge className={classes.featured}>Destacada</Badge>}
      </div>
      <div className={library.cardBody}>
        <h3 className={library.cardTitle}>{item.title}</h3>
        {item.description && <p className={classes.cardDescription}>{item.description}</p>}
        <small>{item.clipIds.length} clips · {item.screenshotIds.length} capturas</small>
      </div>
    </Link>
  );
}

function CollectionMedia({ item, captures }: { item: MediaCollection; captures: ReturnType<typeof useAddScreenshot> }) {
  const { images, loading: loadingImages, loadError, fetchImages } = captures;
  const { data: clips, loading: loadingClips, error, refetch, refreshing } = useGetClips();
  const clipsById = new Map(clips.map((clip) => [clip.id, clip]));
  const imagesById = new Map(images.map((image) => [image.fileId, image]));
  const selectedClips = item.clipIds.flatMap((id) => clipsById.get(id) ?? []);
  const selectedImages = item.screenshotIds.flatMap((id) => {
    const image = imagesById.get(id);
    return image?.url ? [image] : [];
  });

  return (
    <Stack gap="xl">
      <section aria-labelledby="collection-screenshots">
        <Title order={2} id="collection-screenshots" mb="md">Capturas</Title>
        {loadError && item.screenshotIds.length > 0 &&
          <LibraryError message="No pudimos cargar las capturas de esta colección." onRetry={fetchImages} retrying={loadingImages} />}
        {(!loadError || !item.screenshotIds.length || selectedImages.length > 0) &&
          <ScreenshotGallery images={selectedImages} loading={loadingImages && !images.length && item.screenshotIds.length > 0}
            emptyMessage="Esta colección todavía no tiene capturas disponibles." />}
      </section>
      <section aria-labelledby="collection-clips">
        <Title order={2} id="collection-clips" mb="md">Clips</Title>
        {error && item.clipIds.length > 0 && <LibraryError message={error} onRetry={refetch} retrying={refreshing} />}
        {loadingClips && item.clipIds.length ? <Skeleton height={180} /> :
          selectedClips.length ? <ClipsGrid clips={selectedClips} /> : (!error || !item.clipIds.length) &&
            <LibraryEmpty icon={<IconVideoOff size={24} stroke={1.6} />} title="Aún no hay clips"
              description="Los clips de esta colección aparecerán aquí." />}
      </section>
    </Stack>
  );
}

export function CollectionsPage() {
  const { collectionId } = useParams();
  const navigate = useNavigate();
  const { openAccount } = useOutletContext<AccountOutlet>();
  const { user, loading: authLoading } = useAuth();
  const { data, loading, error, reload, refreshing } = useCollections();
  const captures = useAddScreenshot();
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const item = data?.items.find((entry) => entry.id === collectionId);
  const total = data?.items.length ?? 0;

  return (
    <LibraryPage
      title={item?.title || "Colecciones"}
      summary={collectionId ? item?.description : loading ? "Cargando colecciones…" :
        error ? undefined : `${total} ${total === 1 ? "colección publicada" : "colecciones publicadas"}`}
      backLink={collectionId && <Anchor size="sm" component={Link} to="/colecciones">Volver a colecciones</Anchor>}
      actions={!collectionId && (
        <button type="button" className={library.primary} disabled={authLoading} aria-haspopup="dialog"
          onClick={() => user ? setEditing(true) : openAccount({
            description: "Inicia sesión con Google para crear tu colección.",
            resume: () => setEditing(true),
          })}>
          <IconPlus size={17} aria-hidden="true" />
          Crear colección
        </button>
      )}
    >
      {error && <LibraryError message="No pudimos cargar las colecciones." onRetry={reload} retrying={refreshing} />}
      {loading ? (
        <SimpleGrid cols={{ base: 1, sm: 2, lg: 3 }} spacing="lg" role="status" aria-label="Cargando colecciones">
          {[0, 1, 2].map((index) => <Skeleton key={index} height={240} radius="md" />)}
        </SimpleGrid>
      ) : collectionId ? item ? (
        <CollectionMedia key={item.id} item={item} captures={captures} />
      ) : !error && <Text>Colección no encontrada.</Text> : data?.items.length ? (
        <SimpleGrid cols={{ base: 1, sm: 2, lg: 3 }} spacing="lg">
          {data.items.map((entry) => <CollectionCard key={entry.id} item={entry} featured={entry.id === data.featuredId} images={captures.images} />)}
        </SimpleGrid>
      ) : !error && (
        <LibraryEmpty icon={<IconFolder size={24} stroke={1.6} />} title="Aún no hay colecciones"
          description="Las colecciones que se publiquen aparecerán aquí." />
      )}
      <Modal opened={editing && Boolean(user) && !collectionId} onClose={() => { if (!saving) setEditing(false); }}
        title="Crear colección" size="xl" closeOnClickOutside={!saving} closeOnEscape={!saving} withCloseButton={!saving}>
        {editing && user && <CollectionEditor onBusyChange={setSaving} onSaved={(id) => {
          setEditing(false);
          reload();
          navigate(`/colecciones/${encodeURIComponent(id)}`);
        }} />}
      </Modal>
    </LibraryPage>
  );
}
