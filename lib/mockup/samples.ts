import { computeArtworkRect } from "./geometry.ts";
import type { ArtworkComposition, TemplateCustomization } from "./types.ts";

export type SampleKind = "swiss" | "ui" | "emblem";

export const SAMPLE_META: Record<
  SampleKind,
  { label: string; filename: string; dims: string }
> = {
  swiss: {
    label: "Swiss Poster",
    filename: "swiss-exhibition.sample",
    dims: "1200x1500",
  },
  ui: {
    label: "Product UI",
    filename: "meridian-dashboard.sample",
    dims: "1440x960",
  },
  emblem: {
    label: "Brand Emblem",
    filename: "kiln-roastery.sample",
    dims: "1200x1200",
  },
};

export function createSampleCanvas(kind: SampleKind): HTMLCanvasElement {
  const c = document.createElement("canvas");
  if (kind === "ui") {
    c.width = 1440;
    c.height = 960;
    const ctx = c.getContext("2d")!;
    ctx.fillStyle = "#F7F7F5";
    ctx.fillRect(0, 0, c.width, c.height);

    ctx.fillStyle = "#111318";
    ctx.fillRect(0, 0, 260, c.height);
    ctx.fillStyle = "#FFFFFF";
    ctx.font = "600 26px sans-serif";
    ctx.fillText("MERIDIAN", 36, 68);
    ctx.fillStyle = "#1D4ED8";
    ctx.fillRect(36, 118, 188, 42);
    ctx.fillStyle = "#FFFFFF";
    ctx.font = "500 18px sans-serif";
    ctx.fillText("Releases", 56, 145);
    ctx.fillStyle = "#8F96A3";
    ["Deployments", "Environments", "Audit Log", "Settings"].forEach((t, i) => {
      ctx.fillText(t, 56, 206 + i * 52);
    });

    ctx.fillStyle = "#FFFFFF";
    ctx.fillRect(260, 0, c.width - 260, 96);
    ctx.fillStyle = "#E5E7EB";
    ctx.fillRect(260, 95, c.width - 260, 1);
    ctx.fillStyle = "#111318";
    ctx.font = "600 30px sans-serif";
    ctx.fillText("Production Queue", 310, 58);
    ctx.fillStyle = "#1D4ED8";
    ctx.fillRect(1180, 26, 200, 44);
    ctx.fillStyle = "#FFFFFF";
    ctx.font = "600 17px sans-serif";
    ctx.fillText("Promote build", 1222, 54);

    ctx.fillStyle = "#FFFFFF";
    ctx.fillRect(310, 140, 1070, 320);
    ctx.strokeStyle = "#E2DFD7";
    ctx.lineWidth = 2;
    ctx.strokeRect(310, 140, 1070, 320);
    const heights = [120, 175, 140, 210, 195, 240, 225, 180, 250, 215, 235, 260];
    heights.forEach((h, i) => {
      ctx.fillStyle = i === 11 ? "#1D4ED8" : "#181A1F";
      ctx.fillRect(360 + i * 82, 420 - h, 46, h);
    });

    const rows: Array<[string, string, string, string]> = [
      ["v4.18.2", "eu-central-1", "Active", "#15803D"],
      ["v4.18.1", "us-east-1", "Verified", "#1D4ED8"],
      ["v4.17.9", "ap-southeast-1", "Standby", "#52555C"],
      ["v4.17.8", "us-west-2", "Archived", "#52555C"],
    ];
    rows.forEach((r, i) => {
      const y = 500 + i * 96;
      ctx.fillStyle = "#FFFFFF";
      ctx.fillRect(310, y, 1070, 78);
      ctx.strokeStyle = "#E2DFD7";
      ctx.strokeRect(310, y, 1070, 78);
      ctx.fillStyle = "#111318";
      ctx.font = "600 22px monospace";
      ctx.fillText(r[0], 346, y + 48);
      ctx.fillStyle = "#52555C";
      ctx.font = "400 20px monospace";
      ctx.fillText(r[1], 590, y + 48);
      ctx.fillStyle = r[3];
      ctx.font = "600 18px sans-serif";
      ctx.fillText(r[2], 1220, y + 47);
    });
    return c;
  }

  if (kind === "emblem") {
    c.width = 1200;
    c.height = 1200;
    const ctx = c.getContext("2d")!;
    ctx.fillStyle = "#141518";
    ctx.fillRect(0, 0, 1200, 1200);
    ctx.strokeStyle = "#F2EFE9";
    ctx.lineWidth = 10;
    ctx.strokeRect(110, 110, 980, 980);
    ctx.beginPath();
    ctx.arc(600, 520, 210, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = "#D94E2A";
    ctx.beginPath();
    ctx.arc(600, 520, 120, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#141518";
    ctx.fillRect(584, 340, 32, 360);
    ctx.fillStyle = "#F2EFE9";
    ctx.textAlign = "center";
    ctx.font = "700 84px sans-serif";
    ctx.fillText("KILN & CO.", 600, 865);
    ctx.font = "500 28px monospace";
    ctx.fillStyle = "#A0A6B0";
    ctx.fillText("SMALL BATCH ROASTERY / ZURICH", 600, 930);
    return c;
  }

  // Swiss Exhibition Poster
  c.width = 1200;
  c.height = 1500;
  const ctx = c.getContext("2d")!;
  ctx.fillStyle = "#F3EFE6";
  ctx.fillRect(0, 0, 1200, 1500);
  ctx.fillStyle = "#D9381E";
  ctx.beginPath();
  ctx.arc(760, 560, 360, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#121316";
  ctx.fillRect(90, 560, 670, 520);
  ctx.fillStyle = "#1D4ED8";
  ctx.fillRect(760, 760, 350, 320);
  ctx.strokeStyle = "rgba(18,19,22,0.18)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(90, 90);
  ctx.lineTo(1110, 90);
  ctx.moveTo(90, 1140);
  ctx.lineTo(1110, 1140);
  ctx.stroke();
  ctx.fillStyle = "#121316";
  ctx.font = "700 132px sans-serif";
  ctx.fillText("FORM", 84, 240);
  ctx.fillText("& GRID", 84, 372);
  ctx.fillStyle = "#F3EFE6";
  ctx.font = "600 34px monospace";
  ctx.fillText("KUNSTHALLE BASEL", 132, 636);
  ctx.fillText("14.09 / 28.11.2026", 132, 690);
  ctx.fillStyle = "#121316";
  ctx.font = "600 32px sans-serif";
  ctx.fillText("International Graphic Systems", 90, 1220);
  ctx.font = "400 26px monospace";
  ctx.fillStyle = "#52555C";
  ctx.fillText("ARCHIVE EDITION NO. 14 / OFFSET LITHOGRAPH", 90, 1278);
  return c;
}

function getSourceDimensions(source: CanvasImageSource): { w: number; h: number } {
  if (source instanceof HTMLImageElement) {
    return { w: source.naturalWidth || source.width, h: source.naturalHeight || source.height };
  }
  if (source instanceof HTMLCanvasElement || source instanceof ImageBitmap) {
    return { w: source.width, h: source.height };
  }
  return { w: 1000, h: 1000 };
}

export function buildPreparedArtwork(
  source: CanvasImageSource | null,
  targetW: number,
  targetH: number,
  custom: TemplateCustomization,
  composition: ArtworkComposition,
): HTMLCanvasElement {
  const c = document.createElement("canvas");
  c.width = Math.max(2, Math.round(targetW));
  c.height = Math.max(2, Math.round(targetH));
  const ctx = c.getContext("2d")!;

  if (!source) {
    if (composition === "screen") {
      ctx.fillStyle = "#ECEAE4";
      ctx.fillRect(0, 0, c.width, c.height);
    }
    ctx.strokeStyle = "#8D8B83";
    ctx.lineWidth = Math.max(1.5, c.width * 0.004);
    ctx.setLineDash([Math.max(6, c.width * 0.025), Math.max(4, c.width * 0.018)]);
    ctx.strokeRect(c.width * 0.06, c.height * 0.06, c.width * 0.88, c.height * 0.88);
    ctx.setLineDash([]);
    ctx.beginPath();
    ctx.moveTo(c.width * 0.06, c.height * 0.06);
    ctx.lineTo(c.width * 0.94, c.height * 0.94);
    ctx.moveTo(c.width * 0.94, c.height * 0.06);
    ctx.lineTo(c.width * 0.06, c.height * 0.94);
    ctx.strokeStyle = "rgba(141,139,131,0.35)";
    ctx.stroke();
    ctx.fillStyle = "#52555C";
    ctx.font = `500 ${Math.max(11, Math.round(c.width * 0.055))}px monospace`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("DROP DESIGN", c.width / 2, c.height / 2);
    return c;
  }

  if (composition === "screen") {
    ctx.fillStyle = "#F7F6F2";
    ctx.fillRect(0, 0, c.width, c.height);
  }

  const { w: sw, h: sh } = getSourceDimensions(source);
  const rect = computeArtworkRect(
    sw,
    sh,
    c.width,
    c.height,
    custom.fit,
    custom.scale,
    custom.offsetX,
    custom.offsetY,
  );
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(source, rect.x, rect.y, rect.w, rect.h);
  return c;
}
