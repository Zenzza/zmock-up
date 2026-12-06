"use client";

import { useEffect, useRef, useState } from "react";
import { exportTemplateBlob, renderMockup } from "@/lib/mockup/render";
import { resolveBackdrop } from "@/lib/mockup/templates";
import {
  BACKDROP_SWATCHES,
  OBJECT_SWATCHES,
  type ExportFormat,
  type ExportScale,
  type MockupTemplate,
  type TemplateCustomization,
} from "@/lib/mockup/types";

interface FocusedEditorDrawerProps {
  template: MockupTemplate | null;
  previewImage: CanvasImageSource | null;
  exportImage: CanvasImageSource | null;
  customization: TemplateCustomization | null;
  globalBackdrop: string;
  onChange: (next: TemplateCustomization) => void;
  onReset: () => void;
  onClose: () => void;
}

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

export function FocusedEditorDrawer({
  template,
  previewImage,
  exportImage,
  customization,
  globalBackdrop,
  onChange,
  onReset,
  onClose,
}: FocusedEditorDrawerProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const closeBtnRef = useRef<HTMLButtonElement | null>(null);
  const dragRef = useRef<{ x: number; y: number; ox: number; oy: number } | null>(
    null,
  );
  const [format, setFormat] = useState<ExportFormat>("png");
  const [scale, setScale] = useState<ExportScale>(2);
  const [exporting, setExporting] = useState(false);
  const [exportError, setExportError] = useState<string | null>(null);

  const isOpen = Boolean(template && customization);
  const resolvedBackdrop =
    customization ? resolveBackdrop(customization, globalBackdrop) : globalBackdrop;

  useEffect(() => {
    if (!isOpen) return;
    closeBtnRef.current?.focus();
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isOpen, onClose]);

  useEffect(() => {
    if (!template || !customization || !canvasRef.current) return;
    const maxEdge = 960;
    const ratio = template.baseSize.width / template.baseSize.height;
    const cw = ratio >= 1 ? maxEdge : Math.round(maxEdge * ratio);
    const ch = ratio >= 1 ? Math.round(maxEdge / ratio) : maxEdge;
    if (canvasRef.current.width !== cw) canvasRef.current.width = cw;
    if (canvasRef.current.height !== ch) canvasRef.current.height = ch;

    renderMockup(
      canvasRef.current,
      template.id,
      previewImage,
      customization,
      globalBackdrop,
      { showChecker: true },
    );
  }, [template, previewImage, customization, globalBackdrop]);

  if (!template || !customization) return null;

  const update = (patch: Partial<TemplateCustomization>) => {
    onChange({ ...customization, ...patch });
  };

  const nudge = (dx: number, dy: number) => {
    update({
      offsetX: Math.max(-0.5, Math.min(0.5, +(customization.offsetX + dx).toFixed(2))),
      offsetY: Math.max(-0.5, Math.min(0.5, +(customization.offsetY + dy).toFixed(2))),
    });
  };

  const setScalePct = (pct: number) => {
    const clamped = Math.max(50, Math.min(200, pct));
    update({ scale: clamped / 100 });
  };

  const handleExport = async () => {
    setExportError(null);
    setExporting(true);
    try {
      const blob = await exportTemplateBlob(
        template.id,
        exportImage ?? previewImage,
        customization,
        globalBackdrop,
        format,
        scale,
      );
      triggerDownload(blob, `zmockup-${template.id}-${scale}x.${format}`);
    } catch {
      setExportError(
        `Could not export ${format.toUpperCase()} at ${scale}x. Try PNG 1x or check available browser memory.`,
      );
    } finally {
      setExporting(false);
    }
  };

  const aspectValue = `${template.baseSize.width} / ${template.baseSize.height}`;
  const scalePct = Math.round(customization.scale * 100);
  const shadowPct = Math.round(customization.shadowIntensity * 100);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="editor-drawer-title"
      className="fixed inset-0 z-50 flex justify-end bg-black/55"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className="grid h-screen w-[min(1040px,100vw)] grid-cols-1 grid-rows-[56px_minmax(260px,44vh)_minmax(0,1fr)] border-l border-[var(--hairline)] bg-[var(--surface)] lg:grid-cols-[minmax(0,1fr)_340px] lg:grid-rows-[56px_minmax(0,1fr)]"
        style={{ boxShadow: "var(--shadow-drawer)" }}
      >
        <div className="col-span-full flex items-center justify-between gap-4 border-b border-[var(--hairline)] px-5">
          <div className="flex min-w-0 items-baseline gap-3">
            <h2
              id="editor-drawer-title"
              className="truncate text-[1.0625rem] font-semibold tracking-[-0.02em] text-[var(--ink)]"
            >
              {template.name}
            </h2>
            <span className="font-mono-tabular shrink-0 text-xs text-[var(--ink-muted)]">
              {template.baseSize.width}x{template.baseSize.height}
            </span>
          </div>
          <button
            ref={closeBtnRef}
            type="button"
            onClick={onClose}
            aria-label="Close editor"
            className="inline-flex min-h-[34px] items-center rounded-[4px] border border-[var(--hairline-strong)] bg-[var(--surface)] px-3 text-[0.8125rem] font-medium text-[var(--ink)] transition-colors hover:border-[var(--ink)] hover:bg-[var(--surface-subtle)]"
          >
            Close (Esc)
          </button>
        </div>

        <div className="relative flex flex-col items-center justify-center gap-3 overflow-hidden border-b border-[var(--hairline)] bg-[var(--surface-subtle)] p-4 lg:border-r lg:border-b-0 lg:p-6">
          <div
            className="relative flex max-h-full max-w-full cursor-grab items-center justify-center border border-[var(--hairline)] bg-[var(--surface)] active:cursor-grabbing"
            style={{
              aspectRatio: aspectValue,
              width: template.baseSize.width >= template.baseSize.height ? "min(100%, 580px)" : "auto",
              height: template.baseSize.height > template.baseSize.width ? "min(100%, 560px)" : "auto",
              touchAction: "none",
            }}
            aria-label="Interactive mockup preview, drag to reposition artwork"
            onPointerDown={(e) => {
              dragRef.current = {
                x: e.clientX,
                y: e.clientY,
                ox: customization.offsetX,
                oy: customization.offsetY,
              };
              e.currentTarget.setPointerCapture(e.pointerId);
            }}
            onPointerMove={(e) => {
              if (!dragRef.current) return;
              const rect = e.currentTarget.getBoundingClientRect();
              const ox = Math.max(
                -0.5,
                Math.min(0.5, dragRef.current.ox + (e.clientX - dragRef.current.x) / rect.width),
              );
              const oy = Math.max(
                -0.5,
                Math.min(0.5, dragRef.current.oy + (e.clientY - dragRef.current.y) / rect.height),
              );
              update({ offsetX: ox, offsetY: oy });
            }}
            onPointerUp={() => {
              dragRef.current = null;
            }}
          >
            <canvas ref={canvasRef} className="block h-full w-full" />
          </div>
          <p className="m-0 text-xs text-[var(--ink-muted)]">
            Drag inside preview or use position buttons to nudge artwork. Export matches exact frame bounds.
          </p>
        </div>

        <div className="flex flex-col gap-5 overflow-y-auto p-5">
          {template.supportedAngles.length > 1 && (
            <div className="flex flex-col gap-2 border-b border-[var(--hairline)] pb-4">
              <span className="text-[0.8125rem] font-semibold text-[var(--ink)]">
                Studio angle
              </span>
              <div
                className="grid grid-cols-2 overflow-hidden rounded-[4px] border border-[var(--hairline-strong)] bg-[var(--bg)]"
                role="group"
                aria-label="Curated studio angle"
              >
                <button
                  type="button"
                  aria-pressed={customization.angle === "isometric"}
                  onClick={() => update({ angle: "isometric" })}
                  className={`min-h-[36px] text-[0.8125rem] font-medium transition-colors ${
                    customization.angle === "isometric"
                      ? "bg-[var(--ink)] font-semibold text-[var(--surface)]"
                      : "text-[var(--ink-muted)] hover:text-[var(--ink)]"
                  }`}
                >
                  Isometric 3/4
                </button>
                <button
                  type="button"
                  aria-pressed={customization.angle === "front"}
                  onClick={() => update({ angle: "front" })}
                  className={`min-h-[36px] border-l border-[var(--hairline-strong)] text-[0.8125rem] font-medium transition-colors ${
                    customization.angle === "front"
                      ? "bg-[var(--ink)] font-semibold text-[var(--surface)]"
                      : "text-[var(--ink-muted)] hover:text-[var(--ink)]"
                  }`}
                >
                  Front Studio
                </button>
              </div>
            </div>
          )}

          <div className="flex flex-col gap-2 border-b border-[var(--hairline)] pb-4">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[0.8125rem] font-semibold text-[var(--ink)]">
                Object finish
              </span>
              <span className="font-mono-tabular text-xs text-[var(--ink-muted)]">
                {customization.objectColor.toUpperCase()}
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {OBJECT_SWATCHES.map((sw) => {
                const active =
                  customization.objectColor.toLowerCase() === sw.hex.toLowerCase();
                return (
                  <button
                    key={sw.hex}
                    type="button"
                    title={sw.name}
                    aria-label={`${sw.name} (${sw.hex})`}
                    aria-pressed={active}
                    onClick={() => update({ objectColor: sw.hex })}
                    className={`h-7 w-7 rounded-[4px] border border-[var(--hairline-strong)] transition-transform hover:scale-105 ${
                      active ? "outline-2 outline-offset-2 outline-[var(--accent)]" : ""
                    }`}
                    style={{ background: sw.hex }}
                  />
                );
              })}
              <label className="inline-flex h-7 items-center gap-1.5 rounded-[4px] border border-[var(--hairline-strong)] bg-[var(--bg)] px-1.5">
                <input
                  type="color"
                  aria-label="Custom object color"
                  value={customization.objectColor}
                  onChange={(e) => update({ objectColor: e.target.value })}
                  className="h-5 w-5 border-0 bg-transparent p-0"
                />
                <span className="font-mono-tabular text-[0.72rem] text-[var(--ink-muted)]">
                  Hex
                </span>
              </label>
            </div>
          </div>

          <div className="flex flex-col gap-2 border-b border-[var(--hairline)] pb-4">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[0.8125rem] font-semibold text-[var(--ink)]">
                Studio backdrop
              </span>
              <span className="font-mono-tabular text-xs text-[var(--ink-muted)]">
                {resolvedBackdrop === "transparent"
                  ? "TRANSPARENT"
                  : resolvedBackdrop.toUpperCase()}
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {BACKDROP_SWATCHES.map((sw) => {
                const active =
                  resolvedBackdrop.toLowerCase() === sw.hex.toLowerCase();
                return (
                  <button
                    key={sw.hex}
                    type="button"
                    title={sw.name}
                    aria-label={`${sw.name} backdrop`}
                    aria-pressed={active}
                    onClick={() => update({ backdropColor: sw.hex })}
                    className={`h-7 w-7 rounded-[4px] border border-[var(--hairline-strong)] transition-transform hover:scale-105 ${
                      sw.hex === "transparent" ? "swatch-checker" : ""
                    } ${active ? "outline-2 outline-offset-2 outline-[var(--accent)]" : ""}`}
                    style={sw.hex === "transparent" ? undefined : { background: sw.hex }}
                  />
                );
              })}
              <label className="inline-flex h-7 items-center gap-1.5 rounded-[4px] border border-[var(--hairline-strong)] bg-[var(--bg)] px-1.5">
                <input
                  type="color"
                  aria-label="Custom backdrop color"
                  value={resolvedBackdrop === "transparent" ? "#F2F0EB" : resolvedBackdrop}
                  onChange={(e) => update({ backdropColor: e.target.value })}
                  className="h-5 w-5 border-0 bg-transparent p-0"
                />
                <span className="font-mono-tabular text-[0.72rem] text-[var(--ink-muted)]">
                  Hex
                </span>
              </label>
            </div>
          </div>

          <div className="flex flex-col gap-2 border-b border-[var(--hairline)] pb-4">
            <span className="text-[0.8125rem] font-semibold text-[var(--ink)]">
              Artwork fit
            </span>
            <div
              className="grid grid-cols-2 overflow-hidden rounded-[4px] border border-[var(--hairline-strong)] bg-[var(--bg)]"
              role="group"
              aria-label="Artwork fit mode"
            >
              <button
                type="button"
                aria-pressed={customization.fit === "cover"}
                onClick={() => update({ fit: "cover" })}
                className={`min-h-[36px] text-[0.8125rem] font-medium transition-colors ${
                  customization.fit === "cover"
                    ? "bg-[var(--ink)] font-semibold text-[var(--surface)]"
                    : "text-[var(--ink-muted)] hover:text-[var(--ink)]"
                }`}
              >
                Cover
              </button>
              <button
                type="button"
                aria-pressed={customization.fit === "contain"}
                onClick={() => update({ fit: "contain" })}
                className={`min-h-[36px] border-l border-[var(--hairline-strong)] text-[0.8125rem] font-medium transition-colors ${
                  customization.fit === "contain"
                    ? "bg-[var(--ink)] font-semibold text-[var(--surface)]"
                    : "text-[var(--ink-muted)] hover:text-[var(--ink)]"
                }`}
              >
                Contain
              </button>
            </div>
          </div>

          <div className="flex flex-col gap-2 border-b border-[var(--hairline)] pb-4">
            <div className="flex items-center justify-between gap-2">
              <label
                htmlFor="editor-scale-slider"
                className="text-[0.8125rem] font-semibold text-[var(--ink)]"
              >
                Scale
              </label>
              <span className="font-mono-tabular text-xs text-[var(--ink-muted)]">
                {scalePct}%
              </span>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                aria-label="Decrease scale"
                onClick={() => setScalePct(scalePct - 10)}
                className="inline-flex h-8 w-8 items-center justify-center rounded-[4px] border border-[var(--hairline-strong)] bg-[var(--surface)] text-sm font-medium text-[var(--ink)] hover:border-[var(--ink)]"
              >
                -
              </button>
              <input
                id="editor-scale-slider"
                type="range"
                min={50}
                max={200}
                step={5}
                value={scalePct}
                onChange={(e) => setScalePct(Number(e.target.value))}
                className="h-1 flex-1 accent-[var(--accent)]"
              />
              <button
                type="button"
                aria-label="Increase scale"
                onClick={() => setScalePct(scalePct + 10)}
                className="inline-flex h-8 w-8 items-center justify-center rounded-[4px] border border-[var(--hairline-strong)] bg-[var(--surface)] text-sm font-medium text-[var(--ink)] hover:border-[var(--ink)]"
              >
                +
              </button>
            </div>
          </div>

          <div className="flex flex-col gap-2 border-b border-[var(--hairline)] pb-4">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[0.8125rem] font-semibold text-[var(--ink)]">
                Position offset
              </span>
              <span className="font-mono-tabular text-xs text-[var(--ink-muted)]">
                {Math.round(customization.offsetX * 100)}%,{" "}
                {Math.round(customization.offsetY * 100)}%
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                aria-label="Move artwork left"
                onClick={() => nudge(-0.05, 0)}
                className="min-h-[32px] rounded-[4px] border border-[var(--hairline-strong)] bg-[var(--surface)] px-2.5 text-xs font-medium text-[var(--ink)] hover:border-[var(--ink)]"
              >
                Left
              </button>
              <button
                type="button"
                aria-label="Move artwork up"
                onClick={() => nudge(0, -0.05)}
                className="min-h-[32px] rounded-[4px] border border-[var(--hairline-strong)] bg-[var(--surface)] px-2.5 text-xs font-medium text-[var(--ink)] hover:border-[var(--ink)]"
              >
                Up
              </button>
              <button
                type="button"
                aria-label="Move artwork down"
                onClick={() => nudge(0, 0.05)}
                className="min-h-[32px] rounded-[4px] border border-[var(--hairline-strong)] bg-[var(--surface)] px-2.5 text-xs font-medium text-[var(--ink)] hover:border-[var(--ink)]"
              >
                Down
              </button>
              <button
                type="button"
                aria-label="Move artwork right"
                onClick={() => nudge(0.05, 0)}
                className="min-h-[32px] rounded-[4px] border border-[var(--hairline-strong)] bg-[var(--surface)] px-2.5 text-xs font-medium text-[var(--ink)] hover:border-[var(--ink)]"
              >
                Right
              </button>
              <button
                type="button"
                onClick={() => update({ offsetX: 0, offsetY: 0 })}
                className="min-h-[32px] rounded-[4px] px-2 text-xs font-medium text-[var(--ink-muted)] hover:bg-[var(--surface-subtle)] hover:text-[var(--ink)]"
              >
                Center
              </button>
            </div>
          </div>

          <div className="flex flex-col gap-2 border-b border-[var(--hairline)] pb-4">
            <div className="flex items-center justify-between gap-2">
              <label
                htmlFor="editor-shadow-slider"
                className="text-[0.8125rem] font-semibold text-[var(--ink)]"
              >
                Shadow intensity
              </label>
              <span className="font-mono-tabular text-xs text-[var(--ink-muted)]">
                {shadowPct}%
              </span>
            </div>
            <input
              id="editor-shadow-slider"
              type="range"
              min={0}
              max={100}
              step={5}
              value={shadowPct}
              onChange={(e) => update({ shadowIntensity: Number(e.target.value) / 100 })}
              className="h-1 w-full accent-[var(--accent)]"
            />
          </div>

          <div className="mt-auto flex flex-col gap-2">
            {exportError && (
              <div
                role="alert"
                className="rounded-[4px] border border-[var(--danger)] bg-[var(--danger-tint)] px-2.5 py-2 text-xs font-medium text-[var(--danger)]"
              >
                {exportError}
              </div>
            )}
            <div className="grid grid-cols-2 gap-2">
              <label htmlFor="editor-export-format" className="sr-only">
                Export file format
              </label>
              <select
                id="editor-export-format"
                value={format}
                onChange={(e) => setFormat(e.target.value as ExportFormat)}
                className="font-mono-tabular min-h-[36px] rounded-[4px] border border-[var(--hairline-strong)] bg-[var(--bg)] px-2.5 text-xs text-[var(--ink)]"
              >
                <option value="png">PNG</option>
                <option value="webp">WebP</option>
              </select>
              <label htmlFor="editor-export-scale" className="sr-only">
                Export resolution scale
              </label>
              <select
                id="editor-export-scale"
                value={scale}
                onChange={(e) => setScale(Number(e.target.value) as ExportScale)}
                className="font-mono-tabular min-h-[36px] rounded-[4px] border border-[var(--hairline-strong)] bg-[var(--bg)] px-2.5 text-xs text-[var(--ink)]"
              >
                <option value={1}>1x Standard</option>
                <option value={2}>2x Retina</option>
              </select>
            </div>
            <button
              type="button"
              disabled={exporting}
              onClick={handleExport}
              className="inline-flex min-h-[42px] items-center justify-center rounded-[4px] border border-[var(--accent)] bg-[var(--accent)] px-4 text-sm font-medium text-white transition-colors hover:border-[var(--accent-hover)] hover:bg-[var(--accent-hover)]"
            >
              {exporting ? "Exporting..." : `Export ${format.toUpperCase()} ${scale}x`}
            </button>
            <button
              type="button"
              onClick={onReset}
              className="inline-flex min-h-[36px] items-center justify-center rounded-[4px] text-[0.8125rem] font-medium text-[var(--ink-muted)] transition-colors hover:bg-[var(--surface-subtle)] hover:text-[var(--ink)]"
            >
              Reset template
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
