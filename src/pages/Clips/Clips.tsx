import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { useLocation, useOutletContext, useSearchParams } from "react-router-dom";
import { Select, Skeleton, SimpleGrid } from "@mantine/core";
import { IconSearch, IconPlus, IconVideoOff, IconLayoutGrid, IconDownload, IconBrandYoutube, IconTag, IconX } from "@tabler/icons-react";
import { gsap } from "gsap";
import { useDisclosure } from "@mantine/hooks";
import { useAuth } from "../../context/AuthContext";
import { useGetClips } from "../../hooks/Clips/useGetClips";
import { ClipsModalAdd } from "../Dashboard/components";
import { ClipsGrid } from "./ClipsGrid";
import { LibraryEmpty, LibraryError, LibraryPage } from "../../components/LibraryPage";
import library from "../../components/LibraryPage.module.css";
import classes from "./Clips.module.css";
import type { AccountOutlet } from "../Home";
import { searchText } from "../../utils/searchText";

const origins = [
  { value: "all", label: "Todos", icon: IconLayoutGrid },
  { value: "native", label: "Descargables", icon: IconDownload },
  { value: "youtube", label: "YouTube", icon: IconBrandYoutube },
] as const;

export const Clips = () => {
  const { data, error, loading, refetch, refreshing } = useGetClips();
  const { user, loading: authLoading } = useAuth();
  const { openAccount } = useOutletContext<AccountOutlet>();
  const resultsRef = useRef<HTMLDivElement>(null);
  const [filterRevision, setFilterRevision] = useState(0);
  const [opened, { open, close }] = useDisclosure(false);
  const { key: locationKey, state } = useLocation();
  const [searchParams, setSearchParams] = useSearchParams();
  const searchQuery = searchParams.get("q") ?? "";
  const [clipTitle, setClipTitle] = useState(searchQuery);
  const [selectedTag, setSelectedTag] = useState<string | null>(null);
  const [selectedOrigin, setSelectedOrigin] = useState<"all" | "native" | "youtube">("all");
  const [showSuggestions, setShowSuggestions] = useState(false);
  const searchInput = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (state?.focusClipSearch) searchInput.current?.focus({ preventScroll: true });
    setClipTitle(searchQuery);
    setSelectedTag(null);
    setSelectedOrigin("all");
    setShowSuggestions(false);
  }, [searchQuery, locationKey, state]);

  // Extraer etiquetas únicas de los clips
  const allTags = [...new Set(data.flatMap((clip) => clip.tag || []).filter(Boolean))]
    .sort((a, b) => a.localeCompare(b, "es"));

  const query = searchText(clipTitle);
  const hasFilters = Boolean(query) || selectedTag !== null || selectedOrigin !== "all";

  // Filtrado reactivo en memoria (más rápido y sin peticiones extras)
  const displayData = data.filter((clip) => {
    // 1. Filtrar por búsqueda de texto (título o tag)
    const matchesQuery =
      !query ||
      searchText(clip.title).includes(query) ||
      clip.tag.some((tag) => searchText(tag).includes(query));

    // 2. Filtrar por tag seleccionado
    const matchesTag =
      selectedTag === null || (clip.tag && clip.tag.includes(selectedTag));

    // 3. Filtrar por origen (archivo de video vs YouTube legacy)
    const matchesOrigin =
      selectedOrigin === "all" ||
      (selectedOrigin === "native" && !!clip.videoUrl) ||
      (selectedOrigin === "youtube" && !clip.videoUrl && !!clip.embed);

    return matchesQuery && matchesTag && matchesOrigin;
  });
  const suggestions = query ? displayData.filter((clip) => clip.title).slice(0, 5) : [];
  const clearFilters = () => {
    searchInput.current?.focus();
    setClipTitle("");
    setSelectedTag(null);
    setSelectedOrigin("all");
    setShowSuggestions(false);
    setFilterRevision((revision) => revision + 1);
    if (searchParams.has("q")) {
      const next = new URLSearchParams(searchParams);
      next.delete("q");
      setSearchParams(next, { replace: true, preventScrollReset: true });
    }
  };
  useLayoutEffect(() => {
    const results = resultsRef.current;
    if (!results || !filterRevision) return;

    const motion = gsap.matchMedia(results);
    motion.add("(prefers-reduced-motion: no-preference)", () => {
      gsap.from(results, { opacity: 0.86, y: 6, duration: 0.26, ease: "power3.out", clearProps: "transform,opacity" });
    });
    return () => motion.revert();
  }, [filterRevision]);

  return (
    <LibraryPage
      title="Clips"
      summary={loading ? "Cargando clips…" : error && !data.length ? undefined : `${displayData.length} de ${data.length} clips`}
      actions={
        <>
          <div className={library.search} role="search" aria-label="Clips" onBlur={(e) => {
            if (!e.currentTarget.contains(e.relatedTarget)) setShowSuggestions(false);
          }} onKeyDown={(e) => {
            if (e.key === "Escape" && showSuggestions) {
              searchInput.current?.focus();
              setShowSuggestions(false);
            }
          }}>
            <IconSearch size={16} className={library.searchIcon} aria-hidden="true" />
            <input
              ref={searchInput}
              type="text"
              placeholder="Buscar por título o etiqueta"
              className={library.searchInput}
              value={clipTitle}
              onChange={(e) => {
                setClipTitle(e.target.value);
                setShowSuggestions(true);
              }}
              onFocus={() => setShowSuggestions(true)}
              aria-label="Buscar clips por título o etiqueta"
              id="clips-search"
            />

            {showSuggestions && suggestions.length > 0 && (
              <div className={classes.suggestionsDropdown} role="group" aria-label="Títulos sugeridos">
                {suggestions.map((sug) => (
                  <button
                    key={sug.id}
                    type="button"
                    className={classes.suggestionItem}
                    onClick={() => {
                      searchInput.current?.focus();
                      setClipTitle(sug.title);
                      setShowSuggestions(false);
                    }}
                  >
                    <span className={classes.suggestionTitle}>{sug.title}</span>
                    {(sug.videoUrl || sug.embed) && <span
                      className={`${classes.suggestionBadge} ${
                        sug.videoUrl ? classes.sugImageKit : classes.sugYouTube
                      }`}
                    >
                      {sug.videoUrl ? "Descargable" : "YouTube"}
                    </span>}
                  </button>
                ))}
              </div>
            )}
          </div>

          <button
            type="button"
            className={`${library.primary} ${library.contribute}`}
            onClick={() => user ? open() : openAccount({ description: "Inicia sesión con Google para subir un clip.", resume: open })}
            disabled={authLoading}
            id="clips-add-btn"
            aria-haspopup="dialog"
          >
            <IconPlus size={17} aria-hidden="true" />
            <span>Subir clip</span>
          </button>
        </>
      }
      filters={
        <>
          <fieldset className={library.filterGroup}>
            <legend className={library.filterLabel}>Tipo de clip</legend>
            <div className={library.segments}>
              {origins.map(({ value, label, icon: Icon }) => (
                <button key={value} type="button" className={library.segment}
                  aria-pressed={selectedOrigin === value} onClick={() => {
                    if (selectedOrigin !== value) {
                      setSelectedOrigin(value);
                      setFilterRevision((revision) => revision + 1);
                    }
                  }}>
                  <Icon size={16} stroke={1.75} aria-hidden="true" />
                  <span>{label}</span>
                </button>
              ))}
            </div>
          </fieldset>
          <Select
            className={library.select}
            classNames={{ label: library.filterLabel, input: library.selectInput, dropdown: library.selectDropdown }}
            label="Filtrar por etiqueta"
            placeholder="Todas las etiquetas"
            data={allTags}
            value={selectedTag}
            onChange={(tag) => {
              setSelectedTag(tag);
              setFilterRevision((revision) => revision + 1);
            }}
            leftSection={<IconTag size={17} aria-hidden="true" />}
            searchable
            clearable
            clearButtonProps={{ "aria-label": "Quitar etiqueta" }}
            nothingFoundMessage="No hay etiquetas que coincidan"
            maxDropdownHeight={260}
          />
          {hasFilters && (
            <button type="button" className={library.clearFilters} onClick={clearFilters}>
              <IconX size={15} aria-hidden="true" /> Limpiar búsqueda y filtros
            </button>
          )}
        </>
      }
    >
      {error && <LibraryError message={error} onRetry={refetch} retrying={refreshing} />}
      {loading ? (
        <SimpleGrid cols={{ base: 1, sm: 2, lg: 3 }} spacing="lg" role="status" aria-label="Cargando clips">
          {Array.from({ length: 6 }).map((_, i) => (
            <Skeleton key={i} height={280} radius="md" />
          ))}
        </SimpleGrid>
      ) : displayData.length === 0 ? (error ? null : (
        <LibraryEmpty
          icon={<IconVideoOff size={24} stroke={1.6} />}
          title={data.length ? "No encontramos clips" : "Aún no hay clips"}
          description={data.length && hasFilters
            ? "Cambia el título o la etiqueta que buscas, o limpia los filtros."
            : "Usa «Subir clip» para compartir el primero."}
        />
      )) : (
        <div ref={resultsRef}>
          <ClipsGrid clips={displayData} />
        </div>
      )}
      <ClipsModalAdd opened={opened} close={close} refetch={refetch} />
    </LibraryPage>
  );
};
