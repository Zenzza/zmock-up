import { computeFittedStageRect } from "./geometry.ts";
import { renderDeviceTemplate } from "./render-devices.ts";
import { renderPrintMerchTemplate } from "./render-print-merch.ts";
import { getTemplateById, resolveBackdrop } from "./templates.ts";
import type { ExportFormat, ExportScale, TemplateCustomization } from "./types.ts";

export interface RenderOptions {
  showChecker?: boolean;
}

export function renderMockup(
  canvas: HTMLCanvasElement,
  templateId: string,
  sourceImage: CanvasImageSource | null,
  custom: TemplateCustomization,
  globalBackdrop: string,
  options: RenderOptions = {},
): void {
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  const W = canvas.width;
  const H = canvas.height;
  const backdrop = resolveBackdrop(custom, globalBackdrop);
  const showChecker = options.showChecker ?? true;

  ctx.clearRect(0, 0, W, H);

  // Stage 1: Backdrop Pass
  if (backdrop === "transparent") {
    if (showChecker) {
      const sz = Math.max(10, Math.round(W * 0.028));
      for (let y = 0; y < H; y += sz) {
        for (let x = 0; x < W; x += sz) {
          ctx.fillStyle = (Math.floor(x / sz) + Math.floor(y / sz)) % 2 === 0 ? "#E3E3E3" : "#FFFFFF";
          ctx.fillRect(x, y, sz, sz);
        }
      }
    }
  } else {
    ctx.fillStyle = backdrop;
    ctx.fillRect(0, 0, W, H);
    const grad = ctx.createRadialGradient(
      W * 0.5,
      H * 0.42,
      W * 0.08,
      W * 0.5,
      H * 0.5,
      W * 0.72,
    );
    grad.addColorStop(0, "rgba(255,255,255,0.06)");
    grad.addColorStop(1, "rgba(0,0,0,0.06)");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, H);
  }

  // Stages 2-5: Render into aspect-locked centered stage so non-4:3 templates never stretch in 4:3 grid cells
  const tpl = getTemplateById(templateId);
  const stage = tpl
    ? computeFittedStageRect(W, H, tpl.baseSize.width, tpl.baseSize.height)
    : { x: 0, y: 0, w: W, h: H };

  ctx.save();
  ctx.translate(stage.x, stage.y);
  if (!renderDeviceTemplate(ctx, templateId, stage.w, stage.h, sourceImage, custom)) {
    renderPrintMerchTemplate(ctx, templateId, stage.w, stage.h, sourceImage, custom);
  }
  ctx.restore();
}

export function exportTemplateBlob(
  templateId: string,
  sourceImage: CanvasImageSource | null,
  custom: TemplateCustomization,
  globalBackdrop: string,
  format: ExportFormat = "png",
  scale: ExportScale = 1,
): Promise<Blob> {
  return new Promise((resolve, reject) => {
    const tpl = getTemplateById(templateId);
    if (!tpl) {
      reject(new Error(`Unknown template: ${templateId}`));
      return;
    }
    const off = document.createElement("canvas");
    off.width = Math.round(tpl.baseSize.width * scale);
    off.height = Math.round(tpl.baseSize.height * scale);
    renderMockup(off, templateId, sourceImage, custom, globalBackdrop, {
      showChecker: false,
    });
    const mime = format === "webp" ? "image/webp" : "image/png";
    off.toBlob(
      (blob) => {
        if (!blob) reject(new Error("Canvas export failed"));
        else resolve(blob);
      },
      mime,
      0.94,
    );
  });
}
