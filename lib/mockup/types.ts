export type MockupCategory = "devices" | "print" | "merch";
export type FitMode = "cover" | "contain";
export type AngleVariant = "isometric" | "front";
export type ArtworkComposition = "decal" | "screen";
export type ExportFormat = "png" | "webp";
export type ExportScale = 1 | 2;
export type ThemeMode = "light" | "dark";

export interface NormalizedPoint {
  x: number;
  y: number;
}

export type QuadPoints = readonly [
  NormalizedPoint,
  NormalizedPoint,
  NormalizedPoint,
  NormalizedPoint,
];

export interface ColorSwatch {
  name: string;
  hex: string;
}

export interface MockupTemplate {
  id: string;
  name: string;
  category: MockupCategory;
  aspectRatio: "4:5" | "16:10" | "4:3" | "1:1";
  baseSize: { width: number; height: number };
  supportedAngles: readonly AngleVariant[];
  defaultAngle: AngleVariant;
  artworkComposition: ArtworkComposition;
  defaultFit: FitMode;
  surfaceType: "gloss" | "paper" | "fabric" | "ceramic" | "matte";
  defaultObjectColor: string;
}

export interface TemplateCustomization {
  angle: AngleVariant;
  objectColor: string;
  /** null inherits active globalBackdrop; hex string or "transparent" overrides per template */
  backdropColor: string | null;
  fit: FitMode;
  scale: number;
  offsetX: number;
  offsetY: number;
  shadowIntensity: number;
}

export const OBJECT_SWATCHES: readonly ColorSwatch[] = [
  { name: "Titanium Slate", hex: "#68708A" },
  { name: "Matte Obsidian", hex: "#181A1F" },
  { name: "Chalk White", hex: "#F5F4F0" },
  { name: "Titanium Silver", hex: "#D4D7DC" },
  { name: "Warm Sand", hex: "#DDD5C7" },
  { name: "Cobalt Blue", hex: "#1D4ED8" },
] as const;

export const BACKDROP_SWATCHES: readonly ColorSwatch[] = [
  { name: "Warm Paper", hex: "#F2F0EB" },
  { name: "Pure White", hex: "#FFFFFF" },
  { name: "Concrete", hex: "#D9D7D0" },
  { name: "Obsidian", hex: "#1E2228" },
  { name: "Transparent", hex: "transparent" },
] as const;

export const DEFAULT_GLOBAL_BACKDROP = "#F2F0EB";
