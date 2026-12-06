import { getDefaultCustomization, getTemplateById } from "./templates.ts";
import type { AngleVariant, FitMode, TemplateCustomization, ThemeMode } from "./types.ts";

export const MAX_UPLOAD_BYTES = 20 * 1024 * 1024;
export const ALLOWED_UPLOAD_TYPES = new Set([
  "image/png",
  "image/jpeg",
  "image/webp",
  "image/svg+xml",
]);

export type UploadValidationResult = { ok: true } | { ok: false; error: string };

export function validateUploadFile(file: {
  name: string;
  type: string;
  size: number;
}): UploadValidationResult {
  if (!ALLOWED_UPLOAD_TYPES.has(file.type)) {
    return {
      ok: false,
      error: `Unsupported file type (${file.name}). Use PNG, JPG, WebP, or SVG under 20 MB.`,
    };
  }
  if (file.size > MAX_UPLOAD_BYTES) {
    const mb = (file.size / (1024 * 1024)).toFixed(1);
    return {
      ok: false,
      error: `File exceeds 20 MB limit (${mb} MB). Compress the image and try again.`,
    };
  }
  return { ok: true };
}

interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

const THEME_KEY = "zmockup-theme";
const PRESETS_KEY = "zmockup-presets-v1";

function getBrowserStorage(override?: StorageLike): StorageLike | null {
  if (override) return override;
  if (typeof window === "undefined") return null;
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

export function loadStoredTheme(storage?: StorageLike): ThemeMode {
  const store = getBrowserStorage(storage);
  if (!store) return "light";
  try {
    const v = store.getItem(THEME_KEY);
    return v === "dark" ? "dark" : "light";
  } catch {
    return "light";
  }
}

export function saveStoredTheme(theme: ThemeMode, storage?: StorageLike): void {
  const store = getBrowserStorage(storage);
  if (!store) return;
  try {
    store.setItem(THEME_KEY, theme);
  } catch {
    // Ignore storage quota or privacy-mode errors
  }
}

const HEX_COLOR_RE = /^#[0-9a-fA-F]{6}$/;

function clampFinite(val: unknown, min: number, max: number, fallback: number): number {
  if (typeof val !== "number" || !Number.isFinite(val)) return fallback;
  return Math.max(min, Math.min(max, val));
}

export function loadStoredPresets(
  storage?: StorageLike,
): Record<string, TemplateCustomization> {
  const store = getBrowserStorage(storage);
  if (!store) return {};
  try {
    const raw = store.getItem(PRESETS_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return {};

    const clean: Record<string, TemplateCustomization> = {};
    for (const [id, entry] of Object.entries(parsed as Record<string, unknown>)) {
      const tpl = getTemplateById(id);
      if (!tpl || !entry || typeof entry !== "object" || Array.isArray(entry)) continue;
      const e = entry as Record<string, unknown>;
      const def = getDefaultCustomization(tpl);

      const angle: AngleVariant =
        typeof e.angle === "string" && tpl.supportedAngles.includes(e.angle as AngleVariant)
          ? (e.angle as AngleVariant)
          : def.angle;
      const objectColor =
        typeof e.objectColor === "string" && HEX_COLOR_RE.test(e.objectColor)
          ? e.objectColor
          : def.objectColor;
      const backdropColor =
        e.backdropColor === null
          ? null
          : e.backdropColor === "transparent" ||
              (typeof e.backdropColor === "string" && HEX_COLOR_RE.test(e.backdropColor))
            ? e.backdropColor
            : def.backdropColor;
      const fit: FitMode = e.fit === "cover" || e.fit === "contain" ? e.fit : def.fit;

      clean[id] = {
        angle,
        objectColor,
        backdropColor,
        fit,
        scale: clampFinite(e.scale, 0.5, 2, def.scale),
        offsetX: clampFinite(e.offsetX, -0.5, 0.5, def.offsetX),
        offsetY: clampFinite(e.offsetY, -0.5, 0.5, def.offsetY),
        shadowIntensity: clampFinite(e.shadowIntensity, 0, 1, def.shadowIntensity),
      };
    }
    return clean;
  } catch {
    return {};
  }
}

export function saveStoredPresets(
  presets: Record<string, TemplateCustomization>,
  storage?: StorageLike,
): void {
  const store = getBrowserStorage(storage);
  if (!store) return;
  try {
    store.setItem(PRESETS_KEY, JSON.stringify(presets));
  } catch {
    // Ignore storage quota or privacy-mode errors
  }
}
