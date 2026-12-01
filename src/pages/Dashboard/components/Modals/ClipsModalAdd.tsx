import { useState, useCallback, useEffect, useRef } from "react";
import { Alert, Button, FileButton, Group, Image, Modal, Stack, TagsInput, Text, TextInput } from "@mantine/core";
import { IconUpload, IconCheck, IconAlertCircle, IconPhotoPlus } from "@tabler/icons-react";
import { motion, AnimatePresence } from "motion/react";
import { notifications } from "@mantine/notifications";
import { AddClipValues } from "../../../../constants/documents";
import { useAddClips } from "../../../../hooks/Clips/useAddClips";
import { IMAGE_ACCEPT, UPLOAD_LIMITS_MIB, VIDEO_ACCEPT, uploadFileError, uploadMedia } from "../../../../services/uploadMedia";
import classes from "./ClipsModalAdd.module.css";
import { useForm } from "@mantine/form";

export type Props = {
  opened: boolean;
  close: () => void;
  refetch: () => void;
};

export const ClipsModalAdd = ({ opened, close, refetch }: Props) => {
  const { addData, loading } = useAddClips();

  // Estado del upload
  const [uploadState, setUploadState] = useState<
    "idle" | "uploading" | "done" | "error"
  >("idle");
  const [uploadProgress, setUploadProgress] = useState(0);
  const [uploadedUrl, setUploadedUrl] = useState("");
  const [isDragging, setIsDragging] = useState(false);
  const [selectedFileName, setSelectedFileName] = useState("");
  const [thumbnail, setThumbnail] = useState<File | null>(null);
  const [thumbnailPreview, setThumbnailPreview] = useState("");
  const [saving, setSaving] = useState(false);
  const [uploadMessage, setUploadMessage] = useState("");
  const [videoFileError, setVideoFileError] = useState("");
  const [thumbnailError, setThumbnailError] = useState("");
  const [saveError, setSaveError] = useState("");
  const lastFile = useRef<File>();
  const transfer = useRef<AbortController>();
  const publishing = useRef(false);
  const thumbnailInput = useRef<() => void>(null);
  const uploadedThumbnail = useRef<{ file: File; url: string }>();
  const busy = loading || saving;
  const uploadInProgress = uploadState === "uploading";

  useEffect(() => () => transfer.current?.abort(), []);

  useEffect(() => {
    if (!thumbnail) return;
    const url = URL.createObjectURL(thumbnail);
    setThumbnailPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [thumbnail]);

  const clearThumbnail = useCallback(() => {
    setThumbnail(null);
    setThumbnailPreview("");
    setThumbnailError("");
    uploadedThumbnail.current = undefined;
    thumbnailInput.current?.();
  }, []);

  const selectThumbnail = (file: File | null) => {
    if (!file || busy) return;
    const invalid = uploadFileError(file, "clip-thumbnail");
    setThumbnailError(invalid || "");
    if (invalid) {
      thumbnailInput.current?.();
      return;
    }
    setThumbnail(file);
    setThumbnailPreview("");
  };

  const form = useForm({
    mode: "uncontrolled",
    initialValues: { title: "", tag: ["Gracioso"] as string[] },
    validate: {
      title: (v: string) => (v.trim() === "" ? "Escribe un título primero" : null),
    },
  });

  const handleReset = useCallback(() => {
    form.reset();
    setUploadState("idle");
    setUploadProgress(0);
    setUploadedUrl("");
    setSelectedFileName("");
    setUploadMessage("");
    setVideoFileError("");
    setSaveError("");
    lastFile.current = undefined;
    clearThumbnail();
  }, [form, clearThumbnail]);

  const handleClose = useCallback(() => {
    transfer.current?.abort();
    transfer.current = undefined;
    handleReset();
    close();
  }, [close, handleReset]);

  const handleFileSelect = async (file: File | null) => {
    if (!file || transfer.current || uploadState === "done" || busy) return;
    const invalid = uploadFileError(file, "clip");
    setVideoFileError(invalid || "");
    if (invalid) return;
    setSelectedFileName(file.name);
    lastFile.current = file;
    const controller = new AbortController();
    transfer.current = controller;
    setUploadState("uploading");
    setUploadMessage("");
    setUploadProgress(0);
    try {
      const url = await uploadMedia(file, "clip", (progress) => {
        if (!controller.signal.aborted) setUploadProgress(progress);
      }, controller.signal);
      if (controller.signal.aborted) return;
      setUploadedUrl(url);
      setUploadState("done");
    } catch (error) {
      if (!controller.signal.aborted) {
        setUploadState("error");
        setUploadMessage(error instanceof Error ? error.message : "No pudimos subir el video.");
      }
    } finally {
      if (transfer.current === controller) transfer.current = undefined;
    }
  };

  const handleSubmit = useCallback(
    async (values: { title: string; tag: string[] }) => {
      if (!uploadedUrl || publishing.current) return;
      publishing.current = true;
      setSaving(true);
      setSaveError("");
      try {
        let thumbnailUrl: string | undefined;
        if (thumbnail) {
          if (uploadedThumbnail.current?.file === thumbnail) thumbnailUrl = uploadedThumbnail.current.url;
          else {
            thumbnailUrl = await uploadMedia(thumbnail, "clip-thumbnail", () => {});
            uploadedThumbnail.current = { file: thumbnail, url: thumbnailUrl };
          }
        }
        const clipData: AddClipValues = {
          title: values.title,
          tag: values.tag,
          videoUrl: uploadedUrl,
          thumbnailUrl,
        };
        await addData(clipData);
        refetch();
        notifications.show({ message: "Clip publicado." });
        handleClose();
      } catch (error) {
        const code = typeof error === "object" && error && "code" in error ? error.code : undefined;
        setSaveError(code === "permission-denied"
          ? "Tu cuenta no tiene permiso para publicar este clip. Comprueba la sesión."
          : "No pudimos guardar el clip. Tu borrador se conserva y puedes reintentar.");
      } finally {
        publishing.current = false;
        setSaving(false);
      }
    },
    [uploadedUrl, thumbnail, addData, refetch, handleClose]
  );

  const canSave = uploadState === "done" && uploadedUrl !== "";

  return (
    <Modal
      opened={opened}
      onClose={handleClose}
      withCloseButton={!busy}
      closeOnEscape={!busy}
      closeOnClickOutside={!uploadInProgress && !busy}
      closeButtonProps={{ "aria-label": "Cerrar formulario de clip" }}
      title="Subir clip"
      centered
      radius={15}
      size="md"
    >
      <form onSubmit={form.onSubmit(handleSubmit)} aria-busy={busy}>
        {/* Título */}
        <TextInput
          label="Título del clip"
          placeholder="Ej. José se cae del puente"
          withAsterisk
          disabled={busy}
          mb="sm"
          key={form.key("title")}
          {...form.getInputProps("title")}
        />

        {/* Tags */}
        <TagsInput
          label="Etiquetas"
          description="Pulsa Intro después de cada etiqueta."
          placeholder="Ej. Caídas"
          disabled={busy}
          mb="md"
          key={form.key("tag")}
          {...form.getInputProps("tag")}
        />

        {/* Zona de drag & drop */}
        <div
          className={`${classes.dropZone} ${isDragging ? classes.dropZoneDragging : ""} ${uploadState === "done" ? classes.dropZoneDone : ""} ${uploadState === "error" ? classes.dropZoneError : ""}`}
          onDragEnter={() => setIsDragging(true)}
          onDragLeave={() => setIsDragging(false)}
          onDragOver={(e) => { e.preventDefault(); setIsDragging(true); }}
          onDrop={(e) => {
            e.preventDefault();
            setIsDragging(false);
            const f = e.dataTransfer.files[0] ?? null;
            handleFileSelect(f);
          }}
        >
          <AnimatePresence mode="wait">
            {uploadState === "idle" && (
              <motion.div
                key="idle"
                className={classes.dropContent}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
              >
                <IconUpload size={28} stroke={1.5} color="var(--text-muted)" />
                <p className={classes.dropTitle}>Arrastra tu video aquí</p>
                <p className={classes.dropHint}>MP4, MOV o WebM · Hasta {UPLOAD_LIMITS_MIB.clip} MiB</p>
              </motion.div>
            )}

            {uploadState === "uploading" && (
              <motion.div
                key="uploading"
                className={classes.dropContent}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
              >
                <p className={classes.dropTitle} style={{ marginBottom: 12 }}>
                  Subiendo video…
                </p>
                <div className={classes.progressBar} role="progressbar" aria-label="Subiendo video" aria-valuenow={uploadProgress}>
                  <motion.div
                    className={classes.progressFill}
                    initial={{ width: 0 }}
                    animate={{ width: `${uploadProgress}%` }}
                    transition={{ duration: 0.3 }}
                  />
                </div>
                <p className={classes.dropHint} style={{ marginTop: 8 }}>
                  {uploadProgress === 100 ? "Terminando la subida…" : `${uploadProgress}% subido`}
                </p>
                <p className={classes.dropSub}>{selectedFileName}</p>
              </motion.div>
            )}

            {uploadState === "done" && (
              <motion.div
                key="done"
                className={classes.dropContent}
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
              >
                <motion.div
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  transition={{ type: "spring", stiffness: 260, damping: 20 }}
                >
                  <IconCheck size={32} stroke={2} color="var(--accent)" />
                </motion.div>
                <p className={classes.dropTitle}>Video listo para publicar</p>
                <p className={classes.dropSub}>{selectedFileName}</p>
              </motion.div>
            )}

            {uploadState === "error" && (
              <motion.div
                key="error"
                className={classes.dropContent}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
              >
                <IconAlertCircle size={28} stroke={1.5} color="#ff4444" />
                <p className={classes.dropTitle}>{selectedFileName}</p>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
        {videoFileError && <Alert mt="xs" color="red" role="alert">{videoFileError}</Alert>}
        {uploadMessage && <Alert mt="xs" color={uploadState === "error" ? "red" : "blue"}
          role={uploadState === "error" ? "alert" : "status"}>{uploadMessage}</Alert>}
        <Group gap="xs" mt="xs">
          {(uploadState === "idle" || uploadState === "error") && (
            <FileButton onChange={handleFileSelect} accept={VIDEO_ACCEPT}>
              {(props) => <Button {...props} type="button" variant="light">Elegir video</Button>}
            </FileButton>
          )}
          {!uploadInProgress && uploadState !== "done" && lastFile.current && (
            <Button type="button" variant="default" onClick={() => { void handleFileSelect(lastFile.current ?? null); }}>
              {uploadState === "error" ? "Reintentar subida" : "Volver a subir"}
            </Button>
          )}
          {uploadInProgress && <Button type="button" variant="default" onClick={() => {
            transfer.current?.abort();
            transfer.current = undefined;
            setUploadState("idle");
            setUploadMessage("Subida detenida. Puedes volver a subir el mismo video.");
          }}>Detener subida</Button>}
        </Group>
        {!canSave && <Text size="sm" c="dimmed" mt="xs">Para publicar el clip, escribe un título y sube un video.</Text>}

        <Stack gap="xs" mt="md">
          <Text size="sm" fw={600}>Miniatura opcional</Text>
          <Text size="sm" c="dimmed">JPG, PNG o WebP de hasta {UPLOAD_LIMITS_MIB["clip-thumbnail"]} MiB.</Text>
          <Image src={thumbnail && thumbnailPreview ? thumbnailPreview : "/assets/hero.png"}
            fallbackSrc="/assets/hero.png" alt="Vista previa de la miniatura" radius="sm"
            style={{ aspectRatio: "16 / 9", maxWidth: 260, objectFit: "cover" }} />
          <Group gap="xs">
            <FileButton resetRef={thumbnailInput} onChange={selectThumbnail} accept={IMAGE_ACCEPT}>
              {(props) => <Button {...props} type="button" variant="light" size="xs" disabled={busy} leftSection={<IconPhotoPlus size={16} />}>
                {thumbnail ? "Cambiar miniatura" : "Elegir miniatura"}
              </Button>}
            </FileButton>
            {thumbnail && <Button type="button" size="xs" variant="subtle" disabled={busy} onClick={clearThumbnail}>Usar predeterminada</Button>}
          </Group>
          {thumbnailError && <Alert color="red" role="alert">{thumbnailError}</Alert>}
        </Stack>

        {saveError && <Alert mt="md" color="red" role="alert">{saveError}</Alert>}
        <Group justify="flex-end" mt="md">
          <Button type="button" onClick={handleClose} disabled={busy} variant="default" color="gray">
            Cancelar
          </Button>
          <Button
            type="submit"
            loading={busy}
            disabled={!canSave}
          >
            {saveError ? "Reintentar publicación" : "Publicar clip"}
          </Button>
        </Group>
      </form>
    </Modal>
  );
};
