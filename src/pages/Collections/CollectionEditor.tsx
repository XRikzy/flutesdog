import { useEffect, useRef, useState } from "react";
import { Alert, Button, FileButton, Group, ScrollArea, SimpleGrid, Skeleton, Stack, Text, Textarea, TextInput } from "@mantine/core";
import { useForm } from "@mantine/form";
import { IconCheck, IconPhotoPlus, IconVideo, IconSearch } from "@tabler/icons-react";
import { useGetClips } from "../../hooks/Clips/useGetClips";
import { saveCollection, type CollectionValues, type MediaCollection } from "../../services/collections";
import { IMAGE_ACCEPT, UPLOAD_LIMITS_MIB, uploadFileError, uploadMedia } from "../../services/uploadMedia";
import { searchText } from "../../utils/searchText";
import { getClipThumbnail } from "../../utils/clipThumbnail";
import { useAddScreenshot } from "../Screenshots/hook/useAddScreenshot";
import { LibraryError } from "../../components/LibraryPage";
import { CollectionCover, collectionCoverSources } from "./CollectionCover";
import classes from "./Collections.module.css";

interface MediaChoice {
  id: string;
  title: string;
  image?: string;
}

function MediaPicker({ label, choices, value, onChange, loading, disabled, video }: {
  label: string;
  choices: MediaChoice[];
  value: string[];
  onChange: (ids: string[]) => void;
  loading: boolean;
  disabled: boolean;
  video?: boolean;
}) {
  const [query, setQuery] = useState("");
  const term = searchText(query);
  const filtered = choices.filter((choice) => searchText(choice.title).includes(term));
  return (
    <fieldset className={classes.picker} disabled={disabled}>
      <legend>{label} · Selección: {value.length}</legend>
      <Stack gap="sm">
        <TextInput aria-label={`Buscar ${label.toLowerCase()}`} placeholder={`Buscar ${label.toLowerCase()}`}
          value={query} onChange={(event) => setQuery(event.currentTarget.value)} leftSection={<IconSearch size={16} />} />
        {loading ? <Skeleton h={90} /> : filtered.length ? (
          <ScrollArea.Autosize mah={290} offsetScrollbars>
            <SimpleGrid cols={{ base: 2, sm: 3 }} spacing="xs">
              {filtered.map((choice) => {
                const selected = value.includes(choice.id);
                return (
                  <button key={choice.id} type="button" className={classes.choice} aria-pressed={selected}
                    onClick={() => onChange(selected ? value.filter((id) => id !== choice.id) : [...value, choice.id])}>
                    <span className={classes.choiceMedia}>
                      {choice.image && <img src={choice.image} alt="" loading="lazy"
                        onError={(event) => { event.currentTarget.hidden = true; }} />}
                      {video && <IconVideo className={classes.choicePlay} aria-hidden="true" size={19} />}
                      {selected && <IconCheck className={classes.choiceCheck} aria-hidden="true" size={17} />}
                    </span>
                    <span className={classes.choiceTitle}>{choice.title}</span>
                  </button>
                );
              })}
            </SimpleGrid>
          </ScrollArea.Autosize>
        ) : <Text size="sm" c="dimmed">{choices.length ? "No hay coincidencias. Prueba otro nombre." :
          "Todavía no hay contenido para elegir."}</Text>}
      </Stack>
    </fieldset>
  );
}

export function CollectionEditor({ item, onSaved, onBusyChange }: {
  item?: MediaCollection;
  onSaved: (id: string) => void;
  onBusyChange?: (busy: boolean) => void;
}) {
  const { data: clips, loading: loadingClips, error: clipError, refetch, refreshing } = useGetClips();
  const { images, loading: loadingImages, loadError, fetchImages } = useAddScreenshot();
  const [coverFile, setCoverFile] = useState<File | null>(null);
  const [preview, setPreview] = useState("");
  const [error, setError] = useState("");
  const [coverError, setCoverError] = useState("");
  const [saving, setSaving] = useState(false);
  const submitting = useRef(false);
  const [progress, setProgress] = useState<number | null>(null);
  const fileReset = useRef<() => void>(null);
  const uploaded = useRef<{ file: File; url: string }>();
  const form = useForm<CollectionValues>({
    initialValues: {
      title: item?.title || "", description: item?.description || "",
      clipIds: item?.clipIds || [], screenshotIds: item?.screenshotIds || [], coverUrl: item?.coverUrl || "",
    },
    validate: { title: (value) => value.trim() ? null : "Escribe un título." },
  });

  useEffect(() => {
    if (!coverFile) return;
    const url = URL.createObjectURL(coverFile);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [coverFile]);

  const chooseCover = (file: File | null) => {
    if (!file || submitting.current) return;
    const invalid = uploadFileError(file, "collection-cover");
    setCoverError(invalid || "");
    if (invalid) {
      fileReset.current?.();
      return;
    }
    setCoverFile(file);
    setPreview("");
  };

  const save = async (values: CollectionValues) => {
    if (submitting.current) return;
    submitting.current = true;
    setSaving(true);
    onBusyChange?.(true);
    setError("");
    try {
      let coverUrl = values.coverUrl || "";
      if (coverFile) {
        if (uploaded.current?.file === coverFile) coverUrl = uploaded.current.url;
        else {
          setProgress(0);
          coverUrl = await uploadMedia(coverFile, "collection-cover", setProgress);
          uploaded.current = { file: coverFile, url: coverUrl };
        }
      }
      const id = await saveCollection(item?.id || "", { ...values, coverUrl });
      onSaved(id);
    } catch (error) {
      const code = typeof error === "object" && error && "code" in error ? error.code : undefined;
      setError(code === "permission-denied"
        ? "Tu cuenta no tiene permiso para guardar esta colección. Comprueba la sesión."
        : "No pudimos guardar la colección. Tus cambios se conservan y puedes reintentar.");
    } finally {
      submitting.current = false;
      setProgress(null);
      setSaving(false);
      onBusyChange?.(false);
    }
  };

  return (
    <form onSubmit={form.onSubmit(save)} aria-busy={saving}>
      <Stack gap="lg">
        <TextInput label="Título" maxLength={80} required disabled={saving} {...form.getInputProps("title")} />
        <Textarea label="Descripción (opcional)" maxLength={300} disabled={saving} {...form.getInputProps("description")} />
        <Stack gap="xs">
          <Text fw={600}>Portada de la colección</Text>
          <div className={classes.coverPreview}>
            <CollectionCover sources={[
              ...(coverFile && preview ? [preview] : []), ...collectionCoverSources(form.values, images),
            ]} />
          </div>
          <Group gap="sm">
            <FileButton onChange={chooseCover} resetRef={fileReset} accept={IMAGE_ACCEPT}>
              {(props) => <Button {...props} disabled={saving} variant="light" leftSection={<IconPhotoPlus size={17} />}>
                {coverFile || form.values.coverUrl ? "Cambiar portada" : "Subir portada"}
              </Button>}
            </FileButton>
            {(coverFile || form.values.coverUrl) && <Button disabled={saving} variant="subtle" onClick={() => {
              setCoverFile(null);
              setCoverError("");
              form.setFieldValue("coverUrl", "");
              fileReset.current?.();
            }}>Quitar portada propia</Button>}
          </Group>
          {coverError && <Alert color="red" role="alert">{coverError}</Alert>}
          <Text size="sm" c="dimmed">JPG, PNG o WebP de hasta {UPLOAD_LIMITS_MIB["collection-cover"]} MiB.
            Si no subes una portada, se usa la primera captura disponible o la imagen de Perro Flautas.</Text>
        </Stack>
        <Text size="sm">Elige las capturas y los clips que quieres incluir. Vuelve a elegir un elemento para quitarlo.</Text>
        {loadError && <LibraryError message="No pudimos cargar las capturas." onRetry={fetchImages} retrying={loadingImages} />}
        {(!loadError || images.length > 0) && <MediaPicker label="Capturas" choices={images.flatMap((image) => image.fileId && image.url
          ? [{ id: image.fileId, title: image.name, image: image.thumbnail || image.url }] : [])}
          value={form.values.screenshotIds} onChange={(ids) => form.setFieldValue("screenshotIds", ids)}
          loading={loadingImages && !images.length} disabled={saving} />}
        {clipError && <LibraryError message={clipError} onRetry={refetch} retrying={refreshing} />}
        {(!clipError || clips.length > 0) && <MediaPicker label="Clips" choices={clips.map((clip) => ({
          id: clip.id, title: clip.title || "Clip", image: getClipThumbnail(clip),
        }))} value={form.values.clipIds} onChange={(ids) => form.setFieldValue("clipIds", ids)}
          loading={loadingClips} disabled={saving} video />}
        {error && <Alert color="red" role="alert">{error}</Alert>}
        {progress !== null && <Text size="sm" role="status">{progress === 100 ? "Guardando colección…" :
          `Subiendo portada · ${progress}%`}</Text>}
        <Group justify="flex-end">
          <Button type="submit" loading={saving}>{item ? "Guardar cambios" : "Crear colección"}</Button>
        </Group>
      </Stack>
    </form>
  );
}
