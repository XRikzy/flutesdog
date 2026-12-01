import { useRef, useState } from "react";
import { Alert, FileButton, Select } from "@mantine/core";
import { IconAlertTriangle, IconArrowsSort, IconPlus, IconSearch, IconX } from "@tabler/icons-react";
import { motion, AnimatePresence } from "motion/react";
import { useOutletContext } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import { useAddScreenshot } from "./hook/useAddScreenshot";
import { LibraryError, LibraryPage } from "../../components/LibraryPage";
import library from "../../components/LibraryPage.module.css";
import classes from "./Screenshots.module.css";
import { ScreenshotGallery } from "./ScreenshotGallery";
import type { AccountOutlet } from "../Home";
import { searchText } from "../../utils/searchText";
import { IMAGE_ACCEPT, UPLOAD_LIMITS_MIB } from "../../services/uploadMedia";

const dateOptions = [
  { value: "all", label: "Todas" },
  { value: "today", label: "Hoy" },
  { value: "week", label: "Últimos 7 días" },
  { value: "month", label: "Últimos 30 días" },
] as const;

const sortOptions = [
  { value: "recent", label: "Más recientes" },
  { value: "oldest", label: "Más antiguas" },
  { value: "name", label: "Nombre (A–Z)" },
  { value: "size", label: "Tamaño" },
] as const;

export const Screenshots = () => {
  const { images, loading, loadError, fetchImages, addScreenshot, uploading, progress, failedUpload, fileError } = useAddScreenshot();
  const { user, loading: authLoading } = useAuth();
  const { openAccount } = useOutletContext<AccountOutlet>();
  const resetUpload = useRef<() => void>(null);
  const uploadButton = useRef<HTMLButtonElement>(null);
  const searchInput = useRef<HTMLInputElement>(null);
  const [readyToUpload, setReadyToUpload] = useState(false);

  // Filtros y ordenamiento
  const [searchQuery, setSearchQuery] = useState("");
  const [dateFilter, setDateFilter] = useState<(typeof dateOptions)[number]["value"]>("all");
  const [sortBy, setSortBy] = useState<(typeof sortOptions)[number]["value"]>("recent");

  const query = searchText(searchQuery);
  const hasFilters = Boolean(query) || dateFilter !== "all" || sortBy !== "recent";
  const now = new Date();
  const days = dateFilter === "week" ? 7 : dateFilter === "month" ? 30 : 1;
  const periodStart = new Date(now.getFullYear(), now.getMonth(), now.getDate() - days + 1).getTime();
  const filteredImages = images.filter((img) => {
    if (!searchText(img.name).includes(query)) return false;
    if (dateFilter === "all") return true;
    const created = new Date(img.createdAt).getTime();
    return created >= periodStart && created <= now.getTime();
  });

  // 2. Ordenado de imágenes
  const sortedImages = [...filteredImages].sort((a, b) => {
    if (sortBy === "name") {
      return a.name.localeCompare(b.name, "es", { numeric: true });
    }
    if (sortBy === "size") {
      return (b.size || 0) - (a.size || 0);
    }
    const dateA = new Date(a.createdAt).getTime();
    const dateB = new Date(b.createdAt).getTime();
    if (!Number.isFinite(dateA)) return Number.isFinite(dateB) ? 1 : 0;
    if (!Number.isFinite(dateB)) return -1;
    return sortBy === "recent" ? dateB - dateA : dateA - dateB;
  });

  return (
    <LibraryPage
      title="Capturas"
      summary={loading && !images.length ? "Cargando capturas…" : loadError && !images.length ? undefined :
        `${sortedImages.length} de ${images.length} capturas`}
      actions={
        <>
          <div className={library.search}>
            <IconSearch size={16} className={library.searchIcon} aria-hidden="true" />
            <input
              ref={searchInput}
              type="text"
              placeholder="Buscar por nombre"
              className={library.searchInput}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              aria-label="Buscar capturas por nombre"
              id="screenshots-search"
            />
          </div>
          <FileButton accept={IMAGE_ACCEPT} resetRef={resetUpload} disabled={uploading}
              onChange={(file) => {
                resetUpload.current?.();
                if (file) void addScreenshot(file);
              }}>
            {({ onClick }) => (
              <button ref={uploadButton} type="button" className={`${library.primary} ${library.contribute}`} id="screenshots-upload-btn"
                disabled={uploading || authLoading} aria-haspopup={user ? undefined : "dialog"}
                aria-describedby={user ? "capture-upload-help" : undefined}
                onClick={() => {
                  if (user) {
                    setReadyToUpload(false);
                    onClick();
                  } else {
                    openAccount({
                      description: "Inicia sesión con Google para subir una captura.",
                      resume: () => {
                        setReadyToUpload(true);
                        uploadButton.current?.focus();
                      },
                    });
                  }
                }}>
                <IconPlus size={17} aria-hidden="true" />
                Subir captura
              </button>
            )}
          </FileButton>
        </>
      }
      filters={
        <>
          <fieldset className={library.filterGroup}>
            <legend className={library.filterLabel}>Fecha de publicación</legend>
            <div className={`${library.segments} ${classes.dateSegments}`}>
              {dateOptions.map(({ value, label }) => (
                <button key={value} type="button" className={library.segment}
                  aria-pressed={dateFilter === value} onClick={() => setDateFilter(value)}>
                  {label}
                </button>
              ))}
            </div>
          </fieldset>
          <Select
            className={library.select}
            classNames={{ label: library.filterLabel, input: library.selectInput, dropdown: library.selectDropdown }}
            label="Ordenar por"
            data={[...sortOptions]}
            value={sortBy}
            onChange={(value) => setSortBy(sortOptions.find((option) => option.value === value)?.value ?? "recent")}
            allowDeselect={false}
            leftSection={<IconArrowsSort size={17} aria-hidden="true" />}
          />
          {hasFilters && <button type="button" className={library.clearFilters} onClick={() => {
            searchInput.current?.focus();
            setSearchQuery("");
            setDateFilter("all");
            setSortBy("recent");
          }}><IconX size={15} aria-hidden="true" /> Limpiar búsqueda y filtros</button>}
        </>
      }
      feedback={
        <>
          {user && <div className={classes.uploadHelp}>
            <p id="capture-upload-help">La captura se publica al elegir el archivo. JPG, PNG o WebP de hasta {UPLOAD_LIMITS_MIB.screenshot} MiB.</p>
            <p className={classes.uploadNote}>
              <IconAlertTriangle size={16} aria-hidden="true" />
              Por favor, evita subir contenido inapropiado.
            </p>
          </div>}
          <AnimatePresence>
            {uploading && (
              <motion.div
                className={classes.progressWrapper}
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: "auto" }}
                exit={{ opacity: 0, height: 0 }}
              >
                <div className={classes.progressBar} role="progressbar" aria-label="Subiendo captura" aria-valuenow={progress}>
                  <motion.div
                    className={classes.progressFill}
                    initial={{ width: 0 }}
                    animate={{ width: `${progress}%` }}
                    transition={{ duration: 0.3 }}
                  />
                </div>
                <span className={classes.progressLabel}>{progress === 100 ? "Terminando…" : `${progress}%`}</span>
              </motion.div>
            )}
          </AnimatePresence>
        </>
      }
    >
      {user && readyToUpload && <p className={library.summary} role="status">Ya puedes elegir una imagen con «Subir captura».</p>}
      {user && fileError && <Alert color="red" role="alert">{fileError}</Alert>}
      {user && failedUpload && <LibraryError message={failedUpload.message}
        onRetry={() => { void addScreenshot(failedUpload.file); }} retrying={uploading} />}
      {loadError && <LibraryError message="No pudimos cargar las capturas." onRetry={fetchImages} retrying={loading} />}
      {(!loadError || sortedImages.length > 0) && <ScreenshotGallery images={sortedImages} loading={loading && !images.length}
        emptyTitle={images.length ? "No encontramos capturas" : "Aún no hay capturas"}
        emptyMessage={images.length ? "Cambia el nombre que buscas o limpia los filtros." :
          "Usa «Subir captura» para compartir la primera."} />}
    </LibraryPage>
  );
};
