import { useRef, useState } from "react";
import { Alert, FileButton, Tooltip, TextInput, rem, Modal, Button, Text, Group } from "@mantine/core";
import {
  IconPlus,
  IconSearch,
  IconTrash,
  IconPhoto,
  IconExternalLink,
} from "@tabler/icons-react";
import { notifications } from "@mantine/notifications";
import { motion, AnimatePresence } from "motion/react";
import { useAddScreenshot } from "../../Screenshots/hook/useAddScreenshot";
import { deleteScreenshotImage } from "../../Screenshots/service/screenshot.service";
import { LibraryError } from "../../../components/LibraryPage";
import { IMAGE_ACCEPT } from "../../../services/uploadMedia";
import { searchText } from "../../../utils/searchText";
import classes from "./ScreenshotsTable.module.css";

function formatSize(bytes?: number): string {
  if (!bytes) return "0 KB";
  const kb = bytes / 1024;
  if (kb < 1024) return `${kb.toFixed(1)} KB`;
  return `${(kb / 1024).toFixed(1)} MB`;
}

const dateFormat = new Intl.DateTimeFormat("es", { dateStyle: "medium" });

function formatDate(dateVal?: Date | string): string {
  if (!dateVal) return "-";
  const d = new Date(dateVal);
  return Number.isNaN(d.getTime()) ? "-" : dateFormat.format(d);
}

export function ScreenshotsTable() {
  const { images, loading, loadError, fetchImages, addScreenshot, uploading, progress, failedUpload, fileError } = useAddScreenshot();
  const resetUpload = useRef<() => void>(null);
  const [searchQuery, setSearchQuery] = useState("");

  // Control de eliminación
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [deleteFileId, setDeleteFileId] = useState<string>("");
  const [deleteFileName, setDeleteFileName] = useState<string>("");
  const [deleting, setDeleting] = useState(false);

  const handleOpenDelete = (fileId: string, name: string) => {
    setDeleteFileId(fileId);
    setDeleteFileName(name);
    setDeleteModalOpen(true);
  };

  const handleCloseDelete = () => {
    setDeleteFileId("");
    setDeleteFileName("");
    setDeleteModalOpen(false);
  };

  const handleDeleteConfirm = async () => {
    if (!deleteFileId || deleting) return;
    setDeleting(true);
    try {
      await deleteScreenshotImage(deleteFileId);
      fetchImages();
      notifications.show({
        title: "Captura eliminada",
        message: `Se eliminó «${deleteFileName}».`,
        color: "blue",
      });
      handleCloseDelete();
    } catch {
      notifications.show({
        message: "No pudimos eliminar la captura. Vuelve a intentarlo.",
        color: "red",
      });
    } finally {
      setDeleting(false);
    }
  };

  const query = searchText(searchQuery);
  const filteredImages = images.filter((img) =>
    searchText(img.name).includes(query)
  );

  const rows = filteredImages.map((row) => {
    const fileId = row.fileId || "";
    const sizeStr = formatSize(row.size);
    const dateStr = formatDate(row.createdAt);

    return (
      <tr key={row.fileId || row.name} className={classes.tr}>
        {/* Preview Thumbnail */}
        <td className={classes.td}>
          <a href={row.url} target="_blank" rel="noopener noreferrer">
            <div className={classes.screenshotImgWrapper}>
              <img
                src={row.thumbnail || row.url}
                alt={row.name}
                className={classes.screenshotImg}
                loading="lazy"
              />
            </div>
          </a>
        </td>

        {/* Nombre del archivo */}
        <td className={classes.td}>
          <p className={classes.screenshotTitle}>{row.name}</p>
        </td>

        {/* Tamaño */}
        <td className={classes.td}>
          <span className={classes.screenshotSize}>{sizeStr}</span>
        </td>

        {/* Fecha */}
        <td className={classes.td}>
          <span className={classes.screenshotDate}>{dateStr}</span>
        </td>

        {/* Acciones */}
        <td className={classes.td}>
          <div className={classes.actionsCell}>
            <Tooltip label="Ver original" radius="sm">
              <a
                href={row.url}
                target="_blank"
                rel="noopener noreferrer"
                className={classes.actionBtn}
                aria-label={`Abrir captura original: ${row.name}`}
              >
                <IconExternalLink size={16} />
              </a>
            </Tooltip>
            {fileId && (
              <Tooltip label="Eliminar captura" radius="sm">
                <button
                  className={`${classes.actionBtn} ${classes.actionBtnDelete}`}
                  onClick={() => handleOpenDelete(fileId, row.name)}
                  aria-label={`Eliminar captura: ${row.name}`}
                >
                  <IconTrash size={16} stroke={2} />
                </button>
              </Tooltip>
            )}
          </div>
        </td>
      </tr>
    );
  });

  return (
    <div className={classes.container}>
      {/* Barra superior de búsqueda y subida */}
      <div className={classes.searchBar}>
        <TextInput
          placeholder="Buscar por nombre"
          aria-label="Buscar capturas por nombre"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          leftSection={
            <IconSearch
              style={{ width: rem(15), height: rem(15) }}
              stroke={1.5}
            />
          }
          styles={{
            root: { flex: 1 },
            input: {
              backgroundColor: "var(--bg-surface)",
              borderColor: "var(--border)",
              color: "var(--text-primary)",
              height: "36px",
              fontFamily: "var(--font-body)",
              "&:focus": {
                borderColor: "var(--accent)",
              },
            },
          }}
        />
        <FileButton accept={IMAGE_ACCEPT} disabled={uploading} resetRef={resetUpload}
          onChange={(file) => {
            resetUpload.current?.();
            if (file) void addScreenshot(file);
          }}>
          {(props) => (
            <button {...props} type="button" className={classes.uploadButton} disabled={uploading}>
              <IconPlus size={16} aria-hidden="true" />
              Subir captura
            </button>
          )}
        </FileButton>
      </div>

      {fileError && <Alert color="red" role="alert">{fileError}</Alert>}
      {failedUpload && <LibraryError message={failedUpload.message}
        onRetry={() => { void addScreenshot(failedUpload.file); }} retrying={uploading} />}
      {loadError && <LibraryError message="No pudimos cargar las capturas." onRetry={fetchImages} retrying={loading} />}

      {/* Progreso de subida */}
      <AnimatePresence>
        {uploading && (
          <motion.div
            className={classes.progressWrapper}
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
          >
            <div className={classes.progressBar}>
              <motion.div
                className={classes.progressFill}
                initial={{ width: 0 }}
                animate={{ width: `${progress}%` }}
                transition={{ duration: 0.2 }}
              />
            </div>
            <span className={classes.progressLabel}>{progress}%</span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Tabla de screenshots */}
      <div className={classes.tableCard}>
        <div className={classes.tableScroll}>
          <table className={classes.table}>
            <thead>
              <tr>
                <th className={classes.th} style={{ width: "80px" }}>Miniatura</th>
                <th className={classes.th}>Nombre del archivo</th>
                <th className={classes.th} style={{ width: "120px" }}>Tamaño</th>
                <th className={classes.th} style={{ width: "140px" }}>Fecha Subida</th>
                <th className={classes.th} style={{ width: "100px" }}>Acciones</th>
              </tr>
            </thead>
            <tbody>
              {loading && !images.length && !loadError ? (
                <tr>
                  <td
                    colSpan={5}
                    className={classes.td}
                    style={{
                      textAlign: "center",
                      padding: "40px",
                      color: "var(--text-muted)",
                    }}
                  >
                    Cargando capturas…
                  </td>
                </tr>
              ) : rows.length > 0 ? (
                rows
              ) : !loadError && (
                <tr>
                  <td
                    colSpan={5}
                    className={classes.td}
                    style={{
                      textAlign: "center",
                      padding: "40px",
                      color: "var(--text-muted)",
                    }}
                  >
                    <IconPhoto
                      size={36}
                      stroke={1}
                      style={{ marginBottom: "8px", opacity: 0.5 }}
                    />
                    <p>{query ? "No encontramos capturas con ese nombre." : "Aún no hay capturas publicadas."}</p>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal Confirmación de Eliminación */}
      <Modal
        opened={deleteModalOpen}
        onClose={handleCloseDelete}
        title="Eliminar captura"
        centered
        radius="md"
        styles={{
          header: {
            background: "var(--bg-surface)",
            borderBottom: "1px solid var(--border)",
          },
          body: {
            background: "var(--bg-surface)",
            paddingTop: "20px",
          },
        }}
      >
        <Text size="sm" style={{ color: "var(--text-secondary)" }}>
          Se eliminará permanentemente la captura «<strong>{deleteFileName}</strong>».
        </Text>
        <Group justify="flex-end" mt="xl">
          <Button
            onClick={handleCloseDelete}
            variant="default"
            styles={{
              root: {
                backgroundColor: "transparent",
                borderColor: "var(--border)",
                color: "var(--text-secondary)",
                "&:hover": {
                  backgroundColor: "var(--bg-hover)",
                },
              },
            }}
          >
            Cancelar
          </Button>
          <Button
            color="red"
            onClick={handleDeleteConfirm}
            loading={deleting}
            styles={{
              root: {
                backgroundColor: "#ff4a4a",
                color: "#fff",
                "&:hover": {
                  backgroundColor: "#e03e3e",
                },
              },
            }}
          >
            Eliminar captura
          </Button>
        </Group>
      </Modal>
    </div>
  );
}
