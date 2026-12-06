"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { FocusedEditorDrawer } from "@/components/FocusedEditorDrawer";
import { exportTemplateBlob, renderMockup } from "@/lib/mockup/render";
import {
  SAMPLE_META,
  createSampleCanvas,
  type SampleKind,
} from "@/lib/mockup/samples";
import {
  loadStoredPresets,
  loadStoredTheme,
  saveStoredPresets,
  saveStoredTheme,
  validateUploadFile,
} from "@/lib/mockup/storage";
import {
  TEMPLATES,
  getDefaultCustomization,
  getTemplateById,
} from "@/lib/mockup/templates";
import {
  BACKDROP_SWATCHES,
  DEFAULT_GLOBAL_BACKDROP,
  type ExportFormat,
  type ExportScale,
  type MockupCategory,
  type TemplateCustomization,
  type ThemeMode,
} from "@/lib/mockup/types";
import { buildZipBlob, type ZipEntry } from "@/lib/mockup/zip";

type CategoryTab = "all" | MockupCategory;

function triggerDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}

function downsampleForPreview(img: HTMLImageElement): HTMLCanvasElement {
  const maxDim = 1400;
  const w = img.naturalWidth || img.width;
  const h = img.naturalHeight || img.height;
  const scale = Math.min(1, maxDim / Math.max(w, h));
  const c = document.createElement("canvas");
  c.width = Math.max(1, Math.round(w * scale));
  c.height = Math.max(1, Math.round(h * scale));
  const ctx = c.getContext("2d")!;
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(img, 0, 0, c.width, c.height);
  return c;
}

export function StudioWorkspace() {
  const [theme, setTheme] = useState<ThemeMode>("light");
  const [category, setCategory] = useState<CategoryTab>("all");
  const [globalBackdrop, setGlobalBackdrop] = useState<string>(DEFAULT_GLOBAL_BACKDROP);
  const [activeSample, setActiveSample] = useState<SampleKind | null>("swiss");
  const [sourceName, setSourceName] = useState<string>(SAMPLE_META.swiss.filename);
  const [sourceDims, setSourceDims] = useState<string>(SAMPLE_META.swiss.dims);
  const [previewImage, setPreviewImage] = useState<CanvasImageSource | null>(null);
  const [exportImage, setExportImage] = useState<CanvasImageSource | null>(null);
  const [presets, setPresets] = useState<Record<string, TemplateCustomization>>({});
  const [selectedIds, setSelectedIds] = useState<Set<string>>(() => new Set());
  const [activeEditorId, setActiveEditorId] = useState<string | null>(null);
  const [batchOption, setBatchOption] = useState<"png-1" | "png-2" | "webp-2">("png-1");
  const [isDragOver, setIsDragOver] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [busyCardId, setBusyCardId] = useState<string | null>(null);
  const [zipBusy, setZipBusy] = useState(false);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const canvasMapRef = useRef<Map<string, HTMLCanvasElement>>(new Map());
  const lastTriggerRef = useRef<HTMLElement | null>(null);
  const presetsHydratedRef = useRef(false);
  const loadSeqRef = useRef(0);
  const pendingUrlRef = useRef<string | null>(null);

  useEffect(() => {
    return () => {
      if (pendingUrlRef.current) {
        URL.revokeObjectURL(pendingUrlRef.current);
        pendingUrlRef.current = null;
      }
    };
  }, []);

  // Hydrate client-only theme, stored presets, and initial sample via rAF to avoid SSR hydration mismatch
  useEffect(() => {
    const id = requestAnimationFrame(() => {
      const savedTheme = loadStoredTheme();
      setTheme(savedTheme);
      document.documentElement.setAttribute("data-theme", savedTheme);

      const savedPresets = loadStoredPresets();
      if (Object.keys(savedPresets).length > 0) {
        setPresets(savedPresets);
      }
      presetsHydratedRef.current = true;

      const sampleCanvas = createSampleCanvas("swiss");
      setPreviewImage(sampleCanvas);
      setExportImage(sampleCanvas);
    });
    return () => cancelAnimationFrame(id);
  }, []);

  useEffect(() => {
    if (!presetsHydratedRef.current) return;
    saveStoredPresets(presets);
  }, [presets]);

  const toggleTheme = () => {
    const next: ThemeMode = theme === "dark" ? "light" : "dark";
    setTheme(next);
    document.documentElement.setAttribute("data-theme", next);
    saveStoredTheme(next);
  };

  const getCustomization = useCallback(
    (id: string): TemplateCustomization => {
      const tpl = getTemplateById(id)!;
      return presets[id] ?? getDefaultCustomization(tpl);
    },
    [presets],
  );

  const handleFile = useCallback((file: File | null | undefined) => {
    setErrorMessage(null);
    if (!file) return;
    const check = validateUploadFile(file);
    if (!check.ok) {
      setErrorMessage(check.error);
      return;
    }

    const seq = ++loadSeqRef.current;
    if (pendingUrlRef.current) {
      URL.revokeObjectURL(pendingUrlRef.current);
      pendingUrlRef.current = null;
    }

    setStatusMessage(`Decoding ${file.name}...`);
    const url = URL.createObjectURL(file);
    pendingUrlRef.current = url;
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      if (pendingUrlRef.current === url) pendingUrlRef.current = null;
      if (seq !== loadSeqRef.current) return;
      if (img.naturalWidth < 1 || img.naturalHeight < 1) {
        setStatusMessage(null);
        setErrorMessage(
          `Could not use "${file.name}" because its intrinsic dimensions are 0x0. Ensure the image or SVG has explicit width and height.`,
        );
        return;
      }
      const downsampled = downsampleForPreview(img);
      setExportImage(img);
      setPreviewImage(downsampled);
      setSourceName(file.name);
      setSourceDims(`${img.naturalWidth}x${img.naturalHeight}`);
      setActiveSample(null);
      setStatusMessage(null);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      if (pendingUrlRef.current === url) pendingUrlRef.current = null;
      if (seq !== loadSeqRef.current) return;
      setStatusMessage(null);
      setErrorMessage(
        `Could not decode "${file.name}". The file may be corrupted or an unsupported variant.`,
      );
    };
    img.src = url;
  }, []);

  const loadSample = useCallback((kind: SampleKind) => {
    loadSeqRef.current += 1;
    setErrorMessage(null);
    setStatusMessage(null);
    const sampleCanvas = createSampleCanvas(kind);
    setPreviewImage(sampleCanvas);
    setExportImage(sampleCanvas);
    setActiveSample(kind);
    setSourceName(SAMPLE_META[kind].filename);
    setSourceDims(SAMPLE_META[kind].dims);
  }, []);

  const clearDesign = useCallback(() => {
    loadSeqRef.current += 1;
    setErrorMessage(null);
    setStatusMessage(null);
    setPreviewImage(null);
    setExportImage(null);
    setActiveSample(null);
    setSourceName("");
    setSourceDims("");
  }, []);

  // Clipboard paste (Ctrl+V / Cmd+V)
  useEffect(() => {
    const onPaste = (e: ClipboardEvent) => {
      const items = e.clipboardData?.items;
      if (!items) return;
      for (const item of items) {
        if (item.type.startsWith("image/")) {
          handleFile(item.getAsFile());
          break;
        }
      }
    };
    window.addEventListener("paste", onPaste);
    return () => window.removeEventListener("paste", onPaste);
  }, [handleFile]);

  const visibleTemplates = useMemo(
    () =>
      category === "all"
        ? TEMPLATES
        : TEMPLATES.filter((t) => t.category === category),
    [category],
  );

  // Staggered rAF rendering of visible grid canvases (4 cards per frame)
  useEffect(() => {
    let rafId = 0;
    let index = 0;
    const ids = visibleTemplates.map((t) => t.id);

    const step = () => {
      const end = Math.min(index + 4, ids.length);
      for (; index < end; index++) {
        const id = ids[index];
        const canvas = canvasMapRef.current.get(id);
        if (canvas) {
          renderMockup(
            canvas,
            id,
            previewImage,
            getCustomization(id),
            globalBackdrop,
            { showChecker: true },
          );
        }
      }
      if (index < ids.length) {
        rafId = requestAnimationFrame(step);
      }
    };
    rafId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(rafId);
  }, [visibleTemplates, previewImage, getCustomization, globalBackdrop]);

  const allVisibleSelected =
    visibleTemplates.length > 0 &&
    visibleTemplates.every((t) => selectedIds.has(t.id));

  const toggleSelectAllVisible = () => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      for (const t of visibleTemplates) {
        if (allVisibleSelected) next.delete(t.id);
        else next.add(t.id);
      }
      return next;
    });
  };

  const toggleCardSelection = (id: string, checked: boolean) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (checked) next.add(id);
      else next.delete(id);
      return next;
    });
  };

  const handleQuickDownload = async (id: string) => {
    setErrorMessage(null);
    setBusyCardId(id);
    try {
      const blob = await exportTemplateBlob(
        id,
        exportImage ?? previewImage,
        getCustomization(id),
        globalBackdrop,
        "png",
        1,
      );
      triggerDownload(blob, `zmockup-${id}-1x.png`);
    } catch {
      setErrorMessage(`Could not export PNG for ${id}. Please try again.`);
    } finally {
      setBusyCardId(null);
    }
  };

  const handleBatchZip = async () => {
    const ids = Array.from(selectedIds);
    if (ids.length === 0) return;
    const [fmt, scaleStr] = batchOption.split("-") as [ExportFormat, string];
    const scale = Number(scaleStr) as ExportScale;

    setErrorMessage(null);
    setZipBusy(true);
    try {
      const entries: ZipEntry[] = [];
      for (let i = 0; i < ids.length; i++) {
        const id = ids[i];
        setStatusMessage(`Rendering ${i + 1} of ${ids.length} mockups for ZIP archive...`);
        const blob = await exportTemplateBlob(
          id,
          exportImage ?? previewImage,
          getCustomization(id),
          globalBackdrop,
          fmt,
          scale,
        );
        const buf = new Uint8Array(await blob.arrayBuffer());
        entries.push({ name: `zmockup-${id}-${scale}x.${fmt}`, data: buf });
      }
      const zipBlob = buildZipBlob(entries);
      const stamp = new Date().toISOString().slice(0, 10).replace(/-/g, "");
      triggerDownload(zipBlob, `zmockup-bundle-${stamp}.zip`);
    } catch {
      setErrorMessage(
        "Batch ZIP export failed while rendering high-resolution frames. Try PNG 1x or export fewer mockups at once.",
      );
    } finally {
      setZipBusy(false);
      setStatusMessage(null);
    }
  };

  const openEditor = (id: string, trigger: HTMLElement | null) => {
    lastTriggerRef.current = trigger;
    setActiveEditorId(id);
  };

  const closeEditor = useCallback(() => {
    setActiveEditorId(null);
    setTimeout(() => {
      lastTriggerRef.current?.focus();
    }, 0);
  }, []);

  const activeTemplate = activeEditorId ? getTemplateById(activeEditorId) ?? null : null;
  const activeCustomization = activeEditorId ? getCustomization(activeEditorId) : null;

  const categoryCounts = useMemo(
    () => ({
      all: TEMPLATES.length,
      devices: TEMPLATES.filter((t) => t.category === "devices").length,
      print: TEMPLATES.filter((t) => t.category === "print").length,
      merch: TEMPLATES.filter((t) => t.category === "merch").length,
    }),
    [],
  );

  return (
    <div className="flex min-h-screen flex-col bg-[var(--bg)] text-[var(--ink)]">
      <a href="#catalog" className="skip-link">
        Skip to mockup catalog
      </a>

      <header className="sticky top-0 z-40 h-14 border-b border-[var(--hairline)] bg-[var(--surface)]">
        <div className="mx-auto flex h-full w-full max-w-[1440px] items-center justify-between gap-4 px-[clamp(1rem,2.8vw,2.5rem)]">
          <a
            href="#top"
            aria-label="zmock-up home"
            className="inline-flex items-center gap-2 text-[1.0625rem] font-bold tracking-[-0.03em] text-[var(--ink)] no-underline"
          >
            <span
              aria-hidden="true"
              className="relative inline-block h-3.5 w-3.5 shrink-0 border-[1.5px] border-[var(--ink)]"
            >
              <span className="absolute inset-[2px] bg-[var(--accent)]" />
            </span>
            <span>zmock-up</span>
          </a>

          <div className="flex min-w-0 items-center gap-2.5">
            {previewImage && (
              <div className="hidden max-w-[360px] items-center gap-2.5 rounded-[4px] border border-[var(--hairline)] bg-[var(--bg)] px-2.5 py-1 text-[0.8125rem] sm:inline-flex">
                <span className="truncate font-medium text-[var(--ink)]">
                  {sourceName}
                </span>
                <span className="font-mono-tabular shrink-0 text-xs text-[var(--ink-muted)]">
                  {sourceDims}
                </span>
                <button
                  type="button"
                  onClick={clearDesign}
                  aria-label="Clear active design"
                  className="rounded-[4px] px-2 py-0.5 text-xs font-medium text-[var(--ink-muted)] transition-colors hover:bg-[var(--surface-subtle)] hover:text-[var(--ink)]"
                >
                  Clear
                </button>
              </div>
            )}

            <button
              type="button"
              onClick={toggleTheme}
              aria-label={
                theme === "dark" ? "Switch to light mode" : "Switch to dark mode"
              }
              title="Toggle light and dark theme"
              className="inline-flex h-9 w-9 items-center justify-center rounded-[4px] border border-[var(--hairline-strong)] bg-[var(--surface)] text-[var(--ink)] transition-colors hover:border-[var(--ink)] hover:bg-[var(--surface-subtle)]"
            >
              {theme === "dark" ? (
                <svg
                  width="16"
                  height="16"
                  viewBox="0 0 16 16"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.5"
                  strokeLinecap="square"
                  strokeLinejoin="miter"
                  aria-hidden="true"
                >
                  <circle cx="8" cy="8" r="3.2" />
                  <path d="M8 1.5v1.6M8 12.9v1.6M1.5 8h1.6M12.9 8h1.6M3.4 3.4l1.1 1.1M11.5 11.5l1.1 1.1M12.6 3.4l-1.1 1.1M4.5 11.5l-1.1 1.1" />
                </svg>
              ) : (
                <svg
                  width="16"
                  height="16"
                  viewBox="0 0 16 16"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.5"
                  strokeLinecap="square"
                  strokeLinejoin="miter"
                  aria-hidden="true"
                >
                  <path d="M13.5 9.8A5.8 5.8 0 0 1 6.2 2.5a5.8 5.8 0 1 0 7.3 7.3Z" />
                </svg>
              )}
            </button>
          </div>
        </div>
      </header>

      <main id="top" className="flex-1">
        <section
          className="border-b border-[var(--hairline)] bg-[var(--bg)]"
          aria-label="Design upload and sample controls"
        >
          <div className="mx-auto grid w-full max-w-[1440px] grid-cols-1 px-[clamp(1rem,2.8vw,2.5rem)] lg:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)]">
            <div className="flex flex-col justify-between gap-5 border-b border-[var(--hairline)] py-7 lg:border-r lg:border-b-0 lg:py-10 lg:pr-10">
              <div>
                <h1 className="m-0 max-w-[17ch] text-[clamp(1.85rem,3.1vw,2.85rem)] leading-[1.06] font-semibold tracking-[-0.03em] text-balance text-[var(--ink)]">
                  Drop one design. Preview twelve studio mockups.
                </h1>
                <p className="mt-3 mb-0 max-w-[50ch] text-[0.9375rem] text-[var(--ink-muted)]">
                  Curated 3D-angled and isometric studio mockups rendered locally in your browser. Export crisp transparent PNG cutouts, WebP, or a single ZIP archive.
                </p>
              </div>
              <div
                className="flex flex-wrap items-center gap-2"
                role="group"
                aria-label="Built-in sample designs"
              >
                <span className="mr-1 text-xs text-[var(--ink-muted)]">
                  Try sample:
                </span>
                {(["swiss", "ui", "emblem"] as SampleKind[]).map((kind) => {
                  const pressed = activeSample === kind;
                  return (
                    <button
                      key={kind}
                      type="button"
                      aria-pressed={pressed}
                      onClick={() => loadSample(kind)}
                      className={`min-h-[34px] rounded-[4px] border px-2.5 text-[0.8125rem] font-medium transition-colors ${
                        pressed
                          ? "border-[var(--accent)] bg-[var(--accent-tint)] text-[var(--accent-text)]"
                          : "border-[var(--hairline-strong)] bg-[var(--surface)] text-[var(--ink)] hover:border-[var(--ink)]"
                      }`}
                    >
                      {SAMPLE_META[kind].label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex flex-col justify-center gap-3 py-5 lg:py-8 lg:pl-10">
              <div
                aria-label="File upload dropzone"
                onDragEnter={(e) => {
                  e.preventDefault();
                  setIsDragOver(true);
                }}
                onDragOver={(e) => {
                  e.preventDefault();
                  setIsDragOver(true);
                }}
                onDragLeave={(e) => {
                  e.preventDefault();
                  setIsDragOver(false);
                }}
                onDrop={(e) => {
                  e.preventDefault();
                  setIsDragOver(false);
                  handleFile(e.dataTransfer.files?.[0]);
                }}
                className={`flex flex-col items-stretch justify-between gap-4 rounded-[4px] border p-5 transition-colors sm:flex-row sm:items-center ${
                  isDragOver
                    ? "border-solid border-[var(--accent)] bg-[var(--accent-tint)]"
                    : "border-dashed border-[var(--hairline-strong)] bg-[var(--surface)]"
                }`}
              >
                <div className="flex flex-col gap-0.5">
                  <span className="text-[0.9375rem] font-semibold text-[var(--ink)]">
                    {previewImage
                      ? "Drop another file to replace active design"
                      : "Drop design file here or paste (Ctrl+V)"}
                  </span>
                  <span className="font-mono-tabular text-xs text-[var(--ink-muted)]">
                    PNG, JPG, WebP, SVG / max 20 MB
                  </span>
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/png,image/jpeg,image/webp,image/svg+xml"
                    className="sr-only"
                    onChange={(e) => {
                      handleFile(e.target.files?.[0]);
                      e.target.value = "";
                    }}
                  />
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-[4px] border border-[var(--accent)] bg-[var(--accent)] px-4 text-sm font-medium text-white transition-colors hover:border-[var(--accent-hover)] hover:bg-[var(--accent-hover)] sm:min-h-[38px] sm:w-auto"
                  >
                    <svg
                      width="15"
                      height="15"
                      viewBox="0 0 16 16"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.5"
                      strokeLinecap="square"
                      strokeLinejoin="miter"
                      aria-hidden="true"
                    >
                      <path d="M8 11V3M4.5 6.5 8 3l3.5 3.5M2.5 13h11" />
                    </svg>
                    <span>Upload design</span>
                  </button>
                </div>
              </div>

              {previewImage && (
                <div className="flex items-center justify-between gap-2 rounded-[4px] border border-[var(--hairline)] bg-[var(--surface)] px-3 py-1.5 text-[0.8125rem] sm:hidden">
                  <div className="flex min-w-0 items-baseline gap-2">
                    <span className="truncate font-medium text-[var(--ink)]">
                      {sourceName}
                    </span>
                    <span className="font-mono-tabular shrink-0 text-xs text-[var(--ink-muted)]">
                      {sourceDims}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={clearDesign}
                    aria-label="Clear active design"
                    className="inline-flex min-h-[44px] shrink-0 items-center rounded-[4px] px-2.5 text-xs font-semibold text-[var(--ink)] hover:bg-[var(--surface-subtle)]"
                  >
                    Clear
                  </button>
                </div>
              )}

              {errorMessage && (
                <div
                  role="alert"
                  className="flex items-center justify-between gap-3 rounded-[4px] border border-[var(--danger)] bg-[var(--danger-tint)] px-3.5 py-2.5 text-[0.8125rem] font-medium text-[var(--danger)]"
                >
                  <span>{errorMessage}</span>
                  <button
                    type="button"
                    onClick={() => setErrorMessage(null)}
                    className="min-h-[30px] shrink-0 rounded-[4px] px-2 text-xs font-semibold text-[var(--danger)] hover:underline"
                  >
                    Dismiss
                  </button>
                </div>
              )}
            </div>
          </div>
        </section>

        <section
          className="border-b border-[var(--hairline)] bg-[var(--surface)]"
          aria-label="Catalog filters and global studio controls"
        >
          <div className="mx-auto flex min-h-[54px] w-full max-w-[1440px] flex-wrap items-center justify-between gap-x-5 gap-y-2 px-[clamp(1rem,2.8vw,2.5rem)] py-2">
            <div
              className="flex max-w-full items-center gap-1 overflow-x-auto"
              role="tablist"
              aria-label="Mockup category"
            >
              {(
                [
                  ["all", "All", categoryCounts.all],
                  ["devices", "Devices", categoryCounts.devices],
                  ["print", "Print", categoryCounts.print],
                  ["merch", "Merch", categoryCounts.merch],
                ] as const
              ).map(([key, label, count]) => {
                const selected = category === key;
                return (
                  <button
                    key={key}
                    type="button"
                    role="tab"
                    aria-selected={selected}
                    onClick={() => setCategory(key)}
                    className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-[4px] border px-3 text-sm transition-colors ${
                      selected
                        ? "border-[var(--hairline-strong)] bg-[var(--bg)] font-semibold text-[var(--ink)]"
                        : "border-transparent font-medium text-[var(--ink-muted)] hover:bg-[var(--surface-subtle)] hover:text-[var(--ink)]"
                    }`}
                  >
                    <span>{label}</span>
                    <span className="font-mono-tabular text-xs text-[var(--ink-muted)]">
                      {count}
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="flex flex-wrap items-center gap-4">
              <div
                className="inline-flex items-center gap-2"
                role="group"
                aria-label="Global studio backdrop"
              >
                <span className="text-xs font-medium text-[var(--ink-muted)]">
                  Backdrop
                </span>
                {BACKDROP_SWATCHES.map((sw) => {
                  const active = globalBackdrop === sw.hex;
                  return (
                    <button
                      key={sw.hex}
                      type="button"
                      title={sw.name}
                      aria-label={`${sw.name} global backdrop`}
                      aria-pressed={active}
                      onClick={() => setGlobalBackdrop(sw.hex)}
                      className={`h-[22px] w-[22px] rounded-[4px] border border-[var(--hairline-strong)] transition-transform hover:scale-105 ${
                        sw.hex === "transparent" ? "swatch-checker" : ""
                      } ${active ? "outline-2 outline-offset-2 outline-[var(--accent)]" : ""}`}
                      style={sw.hex === "transparent" ? undefined : { background: sw.hex }}
                    />
                  );
                })}
              </div>

              <button
                type="button"
                onClick={toggleSelectAllVisible}
                className="inline-flex min-h-[34px] items-center rounded-[4px] border border-[var(--hairline-strong)] bg-[var(--surface)] px-3 text-[0.8125rem] font-medium text-[var(--ink)] transition-colors hover:border-[var(--ink)] hover:bg-[var(--surface-subtle)]"
              >
                {allVisibleSelected
                  ? `Deselect all (${visibleTemplates.length})`
                  : `Select all (${visibleTemplates.length})`}
              </button>
            </div>
          </div>
        </section>

        {statusMessage && (
          <div
            role="status"
            aria-live="polite"
            className="border-b border-[var(--hairline)] bg-[var(--accent-tint)] py-2.5 text-[0.8125rem] font-medium text-[var(--accent-text)]"
          >
            <div className="font-mono-tabular mx-auto w-full max-w-[1440px] px-[clamp(1rem,2.8vw,2.5rem)]">
              {statusMessage}
            </div>
          </div>
        )}

        <section
          id="catalog"
          aria-label="Mockup catalog grid"
          className="pb-24"
        >
          <div className="mx-auto w-full max-w-[1440px] px-[clamp(1rem,2.8vw,2.5rem)]">
            <div className="swiss-catalog-grid">
              {visibleTemplates.map((tpl) => {
                const isSelected = selectedIds.has(tpl.id);
                const isBusy = busyCardId === tpl.id;
                return (
                  <article
                    key={tpl.id}
                    className={`group relative flex flex-col transition-colors ${
                      isSelected ? "bg-[var(--accent-tint)]" : "bg-[var(--surface)]"
                    }`}
                  >
                    <div className="relative aspect-[4/3] w-full overflow-hidden border-b border-[var(--hairline)] bg-[var(--surface-subtle)]">
                      <div className="absolute top-0 left-0 z-10 flex h-11 w-11 items-center justify-center">
                        <input
                          type="checkbox"
                          checked={isSelected}
                          onChange={(e) => toggleCardSelection(tpl.id, e.target.checked)}
                          aria-label={`Select ${tpl.name} for ZIP export`}
                          className="h-[18px] w-[18px] accent-[var(--accent)]"
                        />
                      </div>

                      <button
                        type="button"
                        onClick={(e) => openEditor(tpl.id, e.currentTarget)}
                        aria-label={`Customize ${tpl.name}`}
                        className="block h-full w-full border-0 bg-transparent p-0 text-left"
                      >
                        <canvas
                          width={640}
                          height={480}
                          ref={(el) => {
                            if (el) canvasMapRef.current.set(tpl.id, el);
                            else canvasMapRef.current.delete(tpl.id);
                          }}
                          className="block h-full w-full object-cover transition-transform duration-200 ease-out group-hover:scale-[1.02]"
                        />
                      </button>

                      <div className="absolute right-2.5 bottom-2.5 z-10 flex gap-1.5 opacity-100 transition-all duration-150 sm:translate-y-1 sm:opacity-0 sm:group-focus-within:translate-y-0 sm:group-focus-within:opacity-100 sm:group-hover:translate-y-0 sm:group-hover:opacity-100">
                        <button
                          type="button"
                          onClick={(e) => openEditor(tpl.id, e.currentTarget)}
                          className="min-h-[34px] rounded-[4px] border border-[var(--hairline-strong)] bg-[var(--surface)] px-2.5 text-xs font-medium text-[var(--ink)] hover:border-[var(--ink)]"
                        >
                          Customize
                        </button>
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => handleQuickDownload(tpl.id)}
                          aria-label={`Download ${tpl.name} as PNG 1x`}
                          className="min-h-[34px] rounded-[4px] border border-[var(--accent)] bg-[var(--accent)] px-2.5 text-xs font-medium text-white hover:border-[var(--accent-hover)] hover:bg-[var(--accent-hover)]"
                        >
                          {isBusy ? "..." : "PNG"}
                        </button>
                      </div>
                    </div>

                    <div className="flex items-baseline justify-between gap-3 px-4 py-3.5">
                      <div className="min-w-0">
                        <h2 className="m-0 truncate text-[0.9375rem] font-semibold tracking-[-0.01em] text-[var(--ink)]">
                          {tpl.name}
                        </h2>
                        <span className="text-xs capitalize text-[var(--ink-muted)]">
                          {tpl.category}
                        </span>
                      </div>
                      <span className="font-mono-tabular shrink-0 text-xs text-[var(--ink-muted)]">
                        {tpl.baseSize.width}x{tpl.baseSize.height}
                      </span>
                    </div>
                  </article>
                );
              })}
            </div>
          </div>
        </section>
      </main>

      {selectedIds.size > 0 && (
        <div
          role="region"
          aria-label="Batch export actions"
          className="fixed bottom-5 left-1/2 z-40 flex max-w-[calc(100vw-1.5rem)] -translate-x-1/2 flex-wrap items-center gap-3 rounded-[8px] border border-[var(--ink)] bg-[var(--surface)] px-3.5 py-2.5"
          style={{ boxShadow: "var(--shadow-float)" }}
        >
          <span className="font-mono-tabular border-r border-[var(--hairline)] pr-3 text-sm font-semibold text-[var(--ink)]">
            {selectedIds.size} selected
          </span>
          <label htmlFor="batch-export-format" className="sr-only">
            Batch export format
          </label>
          <select
            id="batch-export-format"
            value={batchOption}
            onChange={(e) =>
              setBatchOption(e.target.value as "png-1" | "png-2" | "webp-2")
            }
            className="font-mono-tabular min-h-[34px] rounded-[4px] border border-[var(--hairline-strong)] bg-[var(--bg)] px-2 text-xs text-[var(--ink)]"
          >
            <option value="png-1">PNG 1x</option>
            <option value="png-2">PNG 2x</option>
            <option value="webp-2">WebP 2x</option>
          </select>
          <button
            type="button"
            onClick={() => setSelectedIds(new Set())}
            className="min-h-[34px] rounded-[4px] px-2.5 text-[0.8125rem] font-medium text-[var(--ink-muted)] hover:bg-[var(--surface-subtle)] hover:text-[var(--ink)]"
          >
            Clear
          </button>
          <button
            type="button"
            disabled={zipBusy}
            onClick={handleBatchZip}
            className="inline-flex min-h-[36px] items-center justify-center rounded-[4px] border border-[var(--accent)] bg-[var(--accent)] px-3.5 text-[0.8125rem] font-medium text-white transition-colors hover:border-[var(--accent-hover)] hover:bg-[var(--accent-hover)]"
          >
            {zipBusy ? "Building ZIP..." : "Download ZIP"}
          </button>
        </div>
      )}

      <FocusedEditorDrawer
        template={activeTemplate}
        previewImage={previewImage}
        exportImage={exportImage}
        customization={activeCustomization}
        globalBackdrop={globalBackdrop}
        onChange={(next) => {
          if (!activeEditorId) return;
          setPresets((prev) => ({ ...prev, [activeEditorId]: next }));
        }}
        onReset={() => {
          if (!activeTemplate) return;
          setPresets((prev) => ({
            ...prev,
            [activeTemplate.id]: getDefaultCustomization(activeTemplate),
          }));
        }}
        onClose={closeEditor}
      />

      <footer className="border-t border-[var(--hairline)] bg-[var(--surface)] py-5 text-[0.8125rem] text-[var(--ink-muted)]">
        <div className="mx-auto flex w-full max-w-[1440px] flex-wrap items-center justify-between gap-3 px-[clamp(1rem,2.8vw,2.5rem)]">
          <span>
            zmock-up runs 100% locally in your browser. Uploaded designs never leave your device.
          </span>
          <span className="font-mono-tabular text-xs">
            12 templates / PNG, WebP, ZIP
          </span>
        </div>
      </footer>
    </div>
  );
}
