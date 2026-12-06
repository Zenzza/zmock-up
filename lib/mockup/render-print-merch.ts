import {
  drawPerspectiveQuad,
  insetQuad,
  isDarkColor,
  roundRectPath,
  shadeHex,
  shiftQuad,
} from "./geometry.ts";
import { buildPreparedArtwork } from "./samples.ts";
import type { QuadPoints, TemplateCustomization } from "./types.ts";

function applyShadow(
  ctx: CanvasRenderingContext2D,
  blur: number,
  ox: number,
  oy: number,
  alpha: number,
  sh: number,
): void {
  if (sh <= 0.01) return;
  ctx.shadowColor = `rgba(12, 14, 18, ${(alpha * sh).toFixed(3)})`;
  ctx.shadowBlur = blur;
  ctx.shadowOffsetX = ox;
  ctx.shadowOffsetY = oy;
}

function clearShadow(ctx: CanvasRenderingContext2D): void {
  ctx.shadowColor = "transparent";
  ctx.shadowBlur = 0;
  ctx.shadowOffsetX = 0;
  ctx.shadowOffsetY = 0;
}

function fillQuad(
  ctx: CanvasRenderingContext2D,
  q: QuadPoints,
  fill: string | CanvasGradient,
): void {
  ctx.beginPath();
  ctx.moveTo(q[0].x, q[0].y);
  ctx.lineTo(q[1].x, q[1].y);
  ctx.lineTo(q[2].x, q[2].y);
  ctx.lineTo(q[3].x, q[3].y);
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
}

export function renderPrintMerchTemplate(
  ctx: CanvasRenderingContext2D,
  templateId: string,
  W: number,
  H: number,
  sourceImage: CanvasImageSource | null,
  custom: TemplateCustomization,
): boolean {
  const sh = custom.shadowIntensity;
  const obj = custom.objectColor;

  switch (templateId) {
    case "poster-frame": {
      if (custom.angle === "front") {
        const fh = H * 0.80;
        const fw = fh * 0.78;
        const fx = (W - fw) / 2;
        const fy = (H - fh) / 2;
        const frameW = fw * 0.055;
        const matPad = fw * 0.095;

        ctx.save();
        applyShadow(ctx, W * 0.055, W * 0.014, H * 0.036, 0.30, sh);
        ctx.fillStyle = obj;
        ctx.fillRect(fx, fy, fw, fh);
        clearShadow(ctx);

        const mx = fx + frameW;
        const my = fy + frameW;
        const mw = fw - frameW * 2;
        const mh = fh - frameW * 2;
        ctx.fillStyle = "#F8F7F2";
        ctx.fillRect(mx, my, mw, mh);
        ctx.strokeStyle = `rgba(0,0,0,${(0.22 * sh).toFixed(3)})`;
        ctx.lineWidth = Math.max(2, fw * 0.01);
        ctx.strokeRect(mx, my, mw, mh);

        const ax = mx + matPad;
        const ay = my + matPad;
        const aw = mw - matPad * 2;
        const ah = mh - matPad * 2;
        const art = buildPreparedArtwork(sourceImage, aw * 1.2, ah * 1.2, custom, "screen");
        ctx.drawImage(art, ax, ay, aw, ah);
        ctx.strokeStyle = `rgba(0,0,0,${(0.18 * sh).toFixed(3)})`;
        ctx.lineWidth = 1.5;
        ctx.strokeRect(ax, ay, aw, ah);
        ctx.restore();
        return true;
      }

      // 3/4 Isometric Gallery Frame with extruded hardwood depth walls
      const outer: QuadPoints = [
        { x: W * 0.24, y: H * 0.11 },
        { x: W * 0.72, y: H * 0.15 },
        { x: W * 0.72, y: H * 0.87 },
        { x: W * 0.24, y: H * 0.84 },
      ];
      const ex = W * 0.036;
      const ey = H * 0.014;
      const back = shiftQuad(outer, ex, ey);

      ctx.save();
      if (sh > 0.01) {
        applyShadow(ctx, W * 0.055, W * 0.022, H * 0.032, 0.30, sh);
        fillQuad(ctx, back, shadeHex(obj, -32));
        clearShadow(ctx);
      }
      // Right extruded wall
      fillQuad(ctx, [outer[1], back[1], back[2], outer[2]], shadeHex(obj, -28));
      // Bottom extruded wall
      fillQuad(ctx, [outer[3], outer[2], back[2], back[3]], shadeHex(obj, -42));
      // Front face of frame
      fillQuad(ctx, outer, obj);

      // Passe-partout mat
      const matQuad = insetQuad(outer, 0.068, 0.056);
      fillQuad(ctx, matQuad, "#F8F7F2");

      // Recessed artwork window
      const artQuad = insetQuad(matQuad, 0.11, 0.09);
      const art = buildPreparedArtwork(sourceImage, W * 0.56, H * 0.72, custom, "screen");
      drawPerspectiveQuad(ctx, art, artQuad, 12);

      // Subtle inner mat bevel lines
      ctx.strokeStyle = `rgba(0,0,0,${(0.2 * sh).toFixed(3)})`;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(artQuad[0].x, artQuad[0].y);
      artQuad.slice(1).forEach((p) => ctx.lineTo(p.x, p.y));
      ctx.closePath();
      ctx.stroke();
      ctx.restore();
      return true;
    }

    case "flyer-a4": {
      const quad: QuadPoints = [
        { x: W * 0.25, y: H * 0.12 },
        { x: W * 0.73, y: H * 0.17 },
        { x: W * 0.77, y: H * 0.87 },
        { x: W * 0.21, y: H * 0.82 },
      ];
      const stack = shiftQuad(quad, W * 0.008, H * 0.012);

      ctx.save();
      if (sh > 0.01) {
        applyShadow(ctx, W * 0.055, W * 0.018, H * 0.036, 0.26, sh);
        fillQuad(ctx, stack, shadeHex(obj, -24));
        clearShadow(ctx);
      }
      fillQuad(ctx, stack, shadeHex(obj, -18));
      fillQuad(ctx, quad, obj);

      const art = buildPreparedArtwork(sourceImage, W * 0.58, H * 0.75, custom, "decal");
      drawPerspectiveQuad(ctx, art, quad, 12);

      ctx.save();
      ctx.beginPath();
      ctx.moveTo(quad[0].x, quad[0].y);
      quad.slice(1).forEach((p) => ctx.lineTo(p.x, p.y));
      ctx.closePath();
      ctx.clip();
      const shade = ctx.createLinearGradient(quad[0].x, quad[0].y, quad[2].x, quad[2].y);
      shade.addColorStop(0, "rgba(255,255,255,0.06)");
      shade.addColorStop(0.65, "rgba(0,0,0,0)");
      shade.addColorStop(1, `rgba(0,0,0,${(0.16 * sh).toFixed(3)})`);
      ctx.globalCompositeOperation = "multiply";
      ctx.fillStyle = shade;
      ctx.fillRect(0, 0, W, H);
      ctx.restore();
      ctx.restore();
      return true;
    }

    case "book-hardcover": {
      const cover: QuadPoints = [
        { x: W * 0.26, y: H * 0.14 },
        { x: W * 0.74, y: H * 0.17 },
        { x: W * 0.74, y: H * 0.84 },
        { x: W * 0.26, y: H * 0.87 },
      ];
      const spineW = W * 0.058;

      ctx.save();
      applyShadow(ctx, W * 0.06, W * 0.02, H * 0.04, 0.30, sh);
      ctx.beginPath();
      ctx.moveTo(cover[0].x - spineW, cover[0].y + H * 0.02);
      ctx.lineTo(cover[0].x, cover[0].y);
      ctx.lineTo(cover[1].x, cover[1].y);
      ctx.lineTo(cover[2].x, cover[2].y);
      ctx.lineTo(cover[3].x, cover[3].y);
      ctx.lineTo(cover[3].x - spineW, cover[3].y - H * 0.02);
      ctx.closePath();
      ctx.fillStyle = shadeHex(obj, -24);
      ctx.fill();
      clearShadow(ctx);

      // Page block right edge
      ctx.fillStyle = "#EAE6DC";
      ctx.beginPath();
      ctx.moveTo(cover[1].x, cover[1].y + H * 0.012);
      ctx.lineTo(cover[1].x + W * 0.028, cover[1].y + H * 0.022);
      ctx.lineTo(cover[2].x + W * 0.028, cover[2].y - H * 0.012);
      ctx.lineTo(cover[2].x, cover[2].y - H * 0.008);
      ctx.closePath();
      ctx.fill();

      fillQuad(ctx, cover, obj);
      const art = buildPreparedArtwork(sourceImage, W * 0.52, H * 0.72, custom, "decal");
      drawPerspectiveQuad(ctx, art, cover, 12);

      // Spine hinge crease
      const creaseX = cover[0].x + W * 0.032;
      const creaseGrad = ctx.createLinearGradient(creaseX - W * 0.012, 0, creaseX + W * 0.016, 0);
      creaseGrad.addColorStop(0, "rgba(0,0,0,0)");
      creaseGrad.addColorStop(0.45, `rgba(0,0,0,${(0.28 * sh).toFixed(3)})`);
      creaseGrad.addColorStop(0.65, `rgba(255,255,255,${(0.18 * sh).toFixed(3)})`);
      creaseGrad.addColorStop(1, "rgba(0,0,0,0)");
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(cover[0].x, cover[0].y);
      cover.slice(1).forEach((p) => ctx.lineTo(p.x, p.y));
      ctx.closePath();
      ctx.clip();
      ctx.fillStyle = creaseGrad;
      ctx.fillRect(cover[0].x, cover[0].y, W * 0.08, H * 0.75);
      ctx.restore();
      ctx.restore();
      return true;
    }

    case "card-stack": {
      const backCard: QuadPoints = [
        { x: W * 0.30, y: H * 0.42 },
        { x: W * 0.84, y: H * 0.34 },
        { x: W * 0.88, y: H * 0.75 },
        { x: W * 0.34, y: H * 0.84 },
      ];
      const frontCard: QuadPoints = [
        { x: W * 0.13, y: H * 0.21 },
        { x: W * 0.67, y: H * 0.15 },
        { x: W * 0.71, y: H * 0.56 },
        { x: W * 0.17, y: H * 0.62 },
      ];
      const thick = H * 0.013;

      ctx.save();
      // Back solid card + thick paper edge
      applyShadow(ctx, W * 0.045, W * 0.01, H * 0.028, 0.24, sh);
      fillQuad(ctx, shiftQuad(backCard, 0, thick), shadeHex(obj, -28));
      clearShadow(ctx);
      fillQuad(ctx, backCard, obj);

      // Front artwork card + thick cotton paper edge
      applyShadow(ctx, W * 0.055, W * 0.014, H * 0.036, 0.28, sh);
      fillQuad(ctx, shiftQuad(frontCard, 0, thick), "#DAD7CE");
      clearShadow(ctx);
      fillQuad(ctx, frontCard, "#FFFFFF");

      const art = buildPreparedArtwork(sourceImage, W * 0.58, H * 0.44, custom, "decal");
      drawPerspectiveQuad(ctx, art, frontCard, 10);
      ctx.restore();
      return true;
    }

    case "tee-heavy": {
      ctx.save();
      const cx = W / 2;
      const topY = H * 0.11;
      const botY = H * 0.89;
      const bodyW = W * 0.42;
      const sleeveOut = W * 0.36;

      const teePath = () => {
        ctx.beginPath();
        ctx.moveTo(cx - bodyW * 0.26, topY);
        ctx.quadraticCurveTo(cx, topY + H * 0.085, cx + bodyW * 0.26, topY);
        ctx.lineTo(cx + bodyW * 0.52, topY + H * 0.045);
        ctx.lineTo(cx + sleeveOut, topY + H * 0.23);
        ctx.lineTo(cx + sleeveOut * 0.74, topY + H * 0.33);
        ctx.lineTo(cx + bodyW * 0.50, topY + H * 0.265);
        ctx.lineTo(cx + bodyW * 0.51, botY);
        ctx.lineTo(cx - bodyW * 0.51, botY);
        ctx.lineTo(cx - bodyW * 0.50, topY + H * 0.265);
        ctx.lineTo(cx - sleeveOut * 0.74, topY + H * 0.33);
        ctx.lineTo(cx - sleeveOut, topY + H * 0.23);
        ctx.lineTo(cx - bodyW * 0.52, topY + H * 0.045);
        ctx.closePath();
      };

      applyShadow(ctx, W * 0.05, 0, H * 0.03, 0.22, sh);
      teePath();
      ctx.fillStyle = obj;
      ctx.fill();
      clearShadow(ctx);

      ctx.save();
      teePath();
      ctx.clip();

      const pw = bodyW * 0.64;
      const ph = (botY - topY) * 0.46;
      const px = cx - pw / 2;
      const py = topY + (botY - topY) * 0.22;
      const art = buildPreparedArtwork(sourceImage, pw * 1.4, ph * 1.4, custom, "decal");
      ctx.globalAlpha = 0.94;
      ctx.drawImage(art, px, py, pw, ph);
      ctx.globalAlpha = 1;

      const drape = ctx.createLinearGradient(cx - sleeveOut, 0, cx + sleeveOut, 0);
      drape.addColorStop(0, `rgba(0,0,0,${(0.16 * sh).toFixed(3)})`);
      drape.addColorStop(0.24, "rgba(0,0,0,0.02)");
      drape.addColorStop(0.45, "rgba(255,255,255,0.04)");
      drape.addColorStop(0.68, `rgba(0,0,0,${(0.08 * sh).toFixed(3)})`);
      drape.addColorStop(0.84, "rgba(255,255,255,0.02)");
      drape.addColorStop(1, `rgba(0,0,0,${(0.18 * sh).toFixed(3)})`);
      ctx.globalCompositeOperation = "multiply";
      ctx.fillStyle = drape;
      ctx.fillRect(0, 0, W, H);
      ctx.globalCompositeOperation = "source-over";

      // Crew neck rib + collar interior depth
      ctx.beginPath();
      ctx.moveTo(cx - bodyW * 0.26, topY);
      ctx.quadraticCurveTo(cx, topY + H * 0.085, cx + bodyW * 0.26, topY);
      ctx.strokeStyle = shadeHex(obj, isDarkColor(obj) ? 35 : -28);
      ctx.lineWidth = Math.max(4, H * 0.015);
      ctx.stroke();
      ctx.restore();

      teePath();
      ctx.strokeStyle = shadeHex(obj, isDarkColor(obj) ? 28 : -22);
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.restore();
      return true;
    }

    case "tote-canvas": {
      ctx.save();
      const cx = W / 2;
      const bw = W * 0.48;
      const bh = H * 0.56;
      const bx = cx - bw / 2;
      const by = H * 0.34;

      // Back strap + front strap
      ctx.strokeStyle = shadeHex(obj, -24);
      ctx.lineWidth = Math.max(7, W * 0.024);
      ctx.lineCap = "butt";
      ctx.beginPath();
      ctx.moveTo(cx - bw * 0.23, by + 4);
      ctx.bezierCurveTo(cx - bw * 0.23, H * 0.10, cx + bw * 0.23, H * 0.10, cx + bw * 0.23, by + 4);
      ctx.stroke();

      ctx.strokeStyle = shadeHex(obj, -12);
      ctx.lineWidth = Math.max(8, W * 0.028);
      ctx.beginPath();
      ctx.moveTo(cx - bw * 0.27, by + 4);
      ctx.bezierCurveTo(cx - bw * 0.27, H * 0.075, cx + bw * 0.27, H * 0.075, cx + bw * 0.27, by + 4);
      ctx.stroke();

      // Bag silhouette + subtle right gusset depth
      applyShadow(ctx, W * 0.05, 0, H * 0.032, 0.24, sh);
      ctx.beginPath();
      ctx.moveTo(bx, by);
      ctx.lineTo(bx + bw, by);
      ctx.lineTo(bx + bw * 0.96, by + bh);
      ctx.lineTo(bx + bw * 0.04, by + bh);
      ctx.closePath();
      ctx.fillStyle = obj;
      ctx.fill();
      clearShadow(ctx);

      ctx.save();
      ctx.clip();
      const pw = bw * 0.64;
      const ph = bh * 0.60;
      const art = buildPreparedArtwork(sourceImage, pw * 1.4, ph * 1.4, custom, "decal");
      ctx.globalAlpha = 0.94;
      ctx.drawImage(art, cx - pw / 2, by + bh * 0.19, pw, ph);
      ctx.globalAlpha = 1;

      const g = ctx.createLinearGradient(bx, 0, bx + bw, 0);
      g.addColorStop(0, `rgba(0,0,0,${(0.14 * sh).toFixed(3)})`);
      g.addColorStop(0.3, "rgba(255,255,255,0.03)");
      g.addColorStop(0.75, `rgba(0,0,0,${(0.06 * sh).toFixed(3)})`);
      g.addColorStop(1, `rgba(0,0,0,${(0.18 * sh).toFixed(3)})`);
      ctx.globalCompositeOperation = "multiply";
      ctx.fillStyle = g;
      ctx.fillRect(bx, by, bw, bh);
      ctx.globalCompositeOperation = "source-over";

      ctx.strokeStyle = shadeHex(obj, isDarkColor(obj) ? 35 : -25);
      ctx.lineWidth = 1.5;
      ctx.setLineDash([4, 3]);
      ctx.beginPath();
      ctx.moveTo(bx, by + bh * 0.07);
      ctx.lineTo(bx + bw, by + bh * 0.07);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();
      ctx.restore();
      return true;
    }

    case "mug-ceramic": {
      ctx.save();
      const mw = W * 0.42;
      const mh = H * 0.56;
      const mx = W * 0.25;
      const my = (H - mh) / 2 + H * 0.03;

      if (sh > 0.01) {
        ctx.fillStyle = `rgba(12,14,18,${(0.22 * sh).toFixed(3)})`;
        ctx.beginPath();
        ctx.ellipse(mx + mw * 0.54, my + mh + H * 0.015, mw * 0.64, H * 0.04, 0, 0, Math.PI * 2);
        ctx.fill();
      }

      // D-Handle with subtle highlight
      ctx.strokeStyle = shadeHex(obj, -12);
      ctx.lineWidth = Math.max(10, mw * 0.105);
      ctx.beginPath();
      ctx.moveTo(mx + mw - 4, my + mh * 0.22);
      ctx.bezierCurveTo(
        mx + mw + mw * 0.36,
        my + mh * 0.18,
        mx + mw + mw * 0.36,
        my + mh * 0.78,
        mx + mw - 4,
        my + mh * 0.74,
      );
      ctx.stroke();

      // Mug body cylinder
      applyShadow(ctx, W * 0.04, 0, H * 0.025, 0.22, sh);
      roundRectPath(ctx, mx, my, mw, mh, mw * 0.07);
      ctx.fillStyle = obj;
      ctx.fill();
      clearShadow(ctx);

      ctx.save();
      roundRectPath(ctx, mx, my, mw, mh, mw * 0.07);
      ctx.clip();

      const artW = mw * 0.84;
      const artH = mh * 0.66;
      const art = buildPreparedArtwork(sourceImage, artW * 1.4, artH * 1.4, custom, "decal");
      const slices = 24;
      const artY0 = my + (mh - artH) / 2;
      for (let i = 0; i < slices; i++) {
        const t0 = i / slices;
        const t1 = (i + 1) / slices;
        const a0 = (t0 - 0.5) * Math.PI * 0.82;
        const a1 = (t1 - 0.5) * Math.PI * 0.82;
        const x0 = mx + mw / 2 + Math.sin(a0) * (mw * 0.46);
        const x1 = mx + mw / 2 + Math.sin(a1) * (mw * 0.46);
        const curveDrop = Math.cos((a0 + a1) / 2) * (mh * 0.025);
        ctx.drawImage(
          art,
          t0 * art.width,
          0,
          (t1 - t0) * art.width,
          art.height,
          x0,
          artY0 + curveDrop - mh * 0.015,
          Math.max(1, x1 - x0 + 0.7),
          artH,
        );
      }

      const cyl = ctx.createLinearGradient(mx, 0, mx + mw, 0);
      cyl.addColorStop(0, `rgba(0,0,0,${(0.28 * sh).toFixed(3)})`);
      cyl.addColorStop(0.22, "rgba(255,255,255,0)");
      cyl.addColorStop(0.32, `rgba(255,255,255,${(0.22 * sh).toFixed(3)})`);
      cyl.addColorStop(0.45, "rgba(255,255,255,0)");
      cyl.addColorStop(0.78, `rgba(0,0,0,${(0.12 * sh).toFixed(3)})`);
      cyl.addColorStop(1, `rgba(0,0,0,${(0.32 * sh).toFixed(3)})`);
      ctx.fillStyle = cyl;
      ctx.fillRect(mx, my, mw, mh);
      ctx.restore();

      // 3/4 angled elliptical top ceramic rim
      ctx.fillStyle = shadeHex(obj, -26);
      ctx.beginPath();
      ctx.ellipse(mx + mw / 2, my + mh * 0.02, mw * 0.47, mh * 0.045, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = shadeHex(obj, 18);
      ctx.lineWidth = Math.max(2, W * 0.004);
      ctx.stroke();
      ctx.restore();
      return true;
    }

    case "box-minimal": {
      const front: QuadPoints = [
        { x: W * 0.24, y: H * 0.24 },
        { x: W * 0.62, y: H * 0.29 },
        { x: W * 0.62, y: H * 0.85 },
        { x: W * 0.24, y: H * 0.79 },
      ];
      const top: QuadPoints = [
        { x: W * 0.40, y: H * 0.14 },
        { x: W * 0.77, y: H * 0.19 },
        front[1],
        front[0],
      ];
      const side: QuadPoints = [
        front[1],
        top[1],
        { x: W * 0.77, y: H * 0.74 },
        front[2],
      ];

      ctx.save();
      if (sh > 0.01) {
        ctx.fillStyle = `rgba(12,14,18,${(0.22 * sh).toFixed(3)})`;
        ctx.beginPath();
        ctx.moveTo(front[3].x, front[3].y);
        ctx.lineTo(front[2].x, front[2].y);
        ctx.lineTo(side[2].x + W * 0.05, side[2].y + H * 0.03);
        ctx.lineTo(front[3].x + W * 0.06, front[3].y + H * 0.06);
        ctx.closePath();
        ctx.fill();
      }

      fillQuad(ctx, top, shadeHex(obj, 14));
      fillQuad(ctx, side, shadeHex(obj, -32));
      fillQuad(ctx, front, obj);

      const art = buildPreparedArtwork(sourceImage, W * 0.46, H * 0.60, custom, "decal");
      drawPerspectiveQuad(ctx, art, front, 12);

      // Architectural fold seams + tuck flap thumb cutout
      ctx.strokeStyle = `rgba(0,0,0,${(0.2 * sh).toFixed(3)})`;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(front[0].x, front[0].y);
      ctx.lineTo(front[1].x, front[1].y);
      ctx.lineTo(front[2].x, front[2].y);
      ctx.moveTo(front[1].x, front[1].y);
      ctx.lineTo(top[1].x, top[1].y);
      ctx.stroke();
      ctx.restore();
      return true;
    }

    default:
      return false;
  }
}
