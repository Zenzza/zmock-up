import {
  drawPerspectiveQuad,
  insetQuad,
  isDarkColor,
  mapQuad,
  roundRectPath,
  shadeHex,
  shiftQuad,
  tracePerspectiveRoundedRect,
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

function drawExtrudedMetallicShell(
  ctx: CanvasRenderingContext2D,
  frontOuter: QuadPoints,
  ex: number,
  ey: number,
  rx: number,
  ry: number,
  obj: string,
  W: number,
  H: number,
  sh: number,
  steps = 14,
): void {
  const backOuter = shiftQuad(frontOuter, ex, ey);
  if (sh > 0.01) {
    applyShadow(ctx, W * 0.055, W * 0.012, H * 0.036, 0.28, sh);
    tracePerspectiveRoundedRect(ctx, backOuter, rx, ry, 12);
    ctx.fillStyle = shadeHex(obj, -34);
    ctx.fill();
    clearShadow(ctx);
  }

  for (let i = steps; i >= 1; i--) {
    const t = i / steps;
    const q = shiftQuad(frontOuter, ex * t, ey * t);
    tracePerspectiveRoundedRect(ctx, q, rx, ry, 12);
    const metalGrad = ctx.createLinearGradient(q[3].x, q[3].y, q[1].x, q[1].y);
    const lightShift = i === steps ? -34 : i < 4 ? 26 : -6;
    metalGrad.addColorStop(0, shadeHex(obj, lightShift - 18));
    metalGrad.addColorStop(0.42, shadeHex(obj, lightShift + 18));
    metalGrad.addColorStop(0.74, shadeHex(obj, lightShift - 12));
    metalGrad.addColorStop(1, shadeHex(obj, lightShift + 24));
    ctx.fillStyle = metalGrad;
    ctx.fill();
  }

  tracePerspectiveRoundedRect(ctx, backOuter, rx, ry, 12);
  ctx.strokeStyle = shadeHex(obj, -44);
  ctx.lineWidth = Math.max(1, W * 0.0022);
  ctx.stroke();
}

export function renderDeviceTemplate(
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
    case "phone-16": {
      if (custom.angle === "front") {
        const ph = H * 0.82;
        const pw = ph * 0.485;
        const px = (W - pw) / 2;
        const py = (H - ph) / 2;
        const br = pw * 0.145;

        ctx.save();
        applyShadow(ctx, W * 0.055, 0, H * 0.032, 0.28, sh);
        roundRectPath(ctx, px, py, pw, ph, br);
        ctx.fillStyle = obj;
        ctx.fill();
        clearShadow(ctx);
        ctx.lineWidth = Math.max(1.5, W * 0.004);
        ctx.strokeStyle = shadeHex(obj, isDarkColor(obj) ? 42 : -34);
        ctx.stroke();

        // Dark glass face
        const bezelPad = pw * 0.022;
        roundRectPath(ctx, px + bezelPad, py + bezelPad, pw - bezelPad * 2, ph - bezelPad * 2, br - bezelPad);
        ctx.fillStyle = "#0D0E12";
        ctx.fill();

        const pad = pw * 0.05;
        const sx = px + pad;
        const sy = py + pad;
        const sw = pw - pad * 2;
        const shh = ph - pad * 2;
        const sr = br - pad * 0.8;
        const art = buildPreparedArtwork(sourceImage, sw * 1.4, shh * 1.4, custom, "screen");
        ctx.save();
        roundRectPath(ctx, sx, sy, sw, shh, sr);
        ctx.clip();
        ctx.drawImage(art, sx, sy, sw, shh);
        ctx.fillStyle = "#0B0C10";
        ctx.beginPath();
        ctx.arc(px + pw * 0.5, sy + shh * 0.035, pw * 0.024, 0, Math.PI * 2);
        ctx.fill();
        const sheen = ctx.createLinearGradient(sx, sy, sx + sw, sy + shh * 0.7);
        sheen.addColorStop(0, `rgba(255,255,255,${(0.14 * sh).toFixed(3)})`);
        sheen.addColorStop(0.45, "rgba(255,255,255,0)");
        ctx.globalCompositeOperation = "screen";
        ctx.fillStyle = sheen;
        ctx.fillRect(sx, sy, sw, shh);
        ctx.restore();
        ctx.restore();
        return true;
      }

      // Mockuuups-style Isometric 3/4 Extruded Smartphone
      const frontOuter: QuadPoints = [
        { x: W * 0.46, y: H * 0.075 },
        { x: W * 0.81, y: H * 0.075 },
        { x: W * 0.52, y: H * 0.865 },
        { x: W * 0.16, y: H * 0.865 },
      ];
      const ex = W * 0.028;
      const ey = H * 0.042;

      ctx.save();
      drawExtrudedMetallicShell(ctx, frontOuter, ex, ey, 0.135, 0.068, obj, W, H, sh, 14);

      // Right metallic edge buttons (Volume rocker & Power key)
      const drawSideButton = (v0: number, v1: number) => {
        const a = mapQuad(frontOuter, 1.0, v0);
        const b = mapQuad(frontOuter, 1.0, v1);
        const ax = a.x + ex * 0.56;
        const ay = a.y + ey * 0.56;
        const bx = b.x + ex * 0.56;
        const by = b.y + ey * 0.56;
        ctx.save();
        ctx.strokeStyle = shadeHex(obj, -48);
        ctx.lineWidth = Math.max(4.5, W * 0.0115);
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.moveTo(ax, ay);
        ctx.lineTo(bx, by);
        ctx.stroke();

        ctx.strokeStyle = shadeHex(obj, 24);
        ctx.lineWidth = Math.max(2.6, W * 0.0068);
        ctx.beginPath();
        ctx.moveTo(ax - ex * 0.04, ay - ey * 0.04);
        ctx.lineTo(bx - ex * 0.04, by - ey * 0.04);
        ctx.stroke();
        ctx.restore();
      };
      drawSideButton(0.2, 0.34);
      drawSideButton(0.4, 0.5);

      // Bottom rim micro-details (SIM pinhole, USB-C, speaker grille)
      const botL = mapQuad(frontOuter, 0.18, 1.0);
      const botR = mapQuad(frontOuter, 0.82, 1.0);
      const rimPt = (u: number) => ({
        x: botL.x + (botR.x - botL.x) * u + ex * 0.52,
        y: botL.y + (botR.y - botL.y) * u + ey * 0.52,
      });
      const usb0 = rimPt(0.42);
      const usb1 = rimPt(0.56);
      ctx.save();
      ctx.strokeStyle = "#181A20";
      ctx.lineWidth = Math.max(4, W * 0.011);
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(usb0.x, usb0.y);
      ctx.lineTo(usb1.x, usb1.y);
      ctx.stroke();

      const sp0 = rimPt(0.66);
      const sp1 = rimPt(0.84);
      ctx.lineWidth = Math.max(2.4, W * 0.0062);
      ctx.beginPath();
      ctx.moveTo(sp0.x, sp0.y);
      ctx.lineTo(sp1.x, sp1.y);
      ctx.stroke();

      const pin = rimPt(0.24);
      ctx.fillStyle = "#181A20";
      ctx.beginPath();
      ctx.arc(pin.x, pin.y, Math.max(1.4, W * 0.0032), 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // Front glass bezel & rounded perspective display
      tracePerspectiveRoundedRect(ctx, frontOuter, 0.135, 0.068, 12);
      ctx.fillStyle = "#0D0E12";
      ctx.fill();
      ctx.strokeStyle = shadeHex(obj, 36);
      ctx.lineWidth = Math.max(1.2, W * 0.0028);
      ctx.stroke();

      const screenQuad = insetQuad(frontOuter, 0.036, 0.018);
      const art = buildPreparedArtwork(sourceImage, W * 0.72, H * 1.05, custom, "screen");
      ctx.save();
      tracePerspectiveRoundedRect(ctx, screenQuad, 0.115, 0.056, 12);
      ctx.clip();
      drawPerspectiveQuad(ctx, art, screenQuad, 12);

      const camPt = mapQuad(screenQuad, 0.5, 0.034);
      ctx.fillStyle = "#0B0C10";
      ctx.beginPath();
      ctx.ellipse(camPt.x, camPt.y, Math.max(3, W * 0.0085), Math.max(2.4, H * 0.0072), -0.22, 0, Math.PI * 2);
      ctx.fill();

      const sheen = ctx.createLinearGradient(screenQuad[0].x, screenQuad[0].y, screenQuad[2].x, screenQuad[2].y);
      sheen.addColorStop(0, `rgba(255,255,255,${(0.14 * sh).toFixed(3)})`);
      sheen.addColorStop(0.38, "rgba(255,255,255,0)");
      ctx.globalCompositeOperation = "screen";
      ctx.fillStyle = sheen;
      ctx.fillRect(0, 0, W, H);
      ctx.restore();
      ctx.restore();
      return true;
    }

    case "laptop-pro": {
      if (custom.angle === "front") {
        const lw = W * 0.70;
        const lh = lw * 0.62;
        const lx = (W - lw) / 2;
        const ly = H * 0.15;
        const bezel = lw * 0.026;

        ctx.save();
        if (sh > 0.01) {
          ctx.fillStyle = `rgba(12,14,18,${(0.2 * sh).toFixed(3)})`;
          ctx.beginPath();
          ctx.ellipse(W / 2, ly + lh + H * 0.056, lw * 0.58, H * 0.028, 0, 0, Math.PI * 2);
          ctx.fill();
        }
        applyShadow(ctx, W * 0.04, 0, H * 0.02, 0.22, sh);
        roundRectPath(ctx, lx, ly, lw, lh, lw * 0.028);
        ctx.fillStyle = "#111317";
        ctx.fill();
        clearShadow(ctx);
        ctx.strokeStyle = shadeHex(obj, -16);
        ctx.lineWidth = Math.max(1.6, W * 0.003);
        ctx.stroke();

        const sx = lx + bezel;
        const sy = ly + bezel;
        const sw = lw - bezel * 2;
        const shh = lh - bezel * 2.25;
        const art = buildPreparedArtwork(sourceImage, sw * 1.3, shh * 1.3, custom, "screen");
        ctx.save();
        roundRectPath(ctx, sx, sy, sw, shh, lw * 0.008);
        ctx.clip();
        ctx.drawImage(art, sx, sy, sw, shh);
        // MacBook webcam notch
        ctx.fillStyle = "#0B0C10";
        roundRectPath(ctx, W / 2 - sw * 0.065, sy - 2, sw * 0.13, shh * 0.045, 4);
        ctx.fill();
        const gloss = ctx.createLinearGradient(sx, sy, sx + sw * 0.8, sy + shh);
        gloss.addColorStop(0, `rgba(255,255,255,${(0.11 * sh).toFixed(3)})`);
        gloss.addColorStop(0.5, "rgba(255,255,255,0)");
        ctx.globalCompositeOperation = "screen";
        ctx.fillStyle = gloss;
        ctx.fillRect(sx, sy, sw, shh);
        ctx.restore();

        const bw = lw * 1.18;
        const bx = (W - bw) / 2;
        const by = ly + lh;
        const bh = H * 0.046;
        const baseGrad = ctx.createLinearGradient(bx, by, bx + bw, by);
        baseGrad.addColorStop(0, shadeHex(obj, -26));
        baseGrad.addColorStop(0.2, shadeHex(obj, 10));
        baseGrad.addColorStop(0.8, obj);
        baseGrad.addColorStop(1, shadeHex(obj, -30));
        ctx.fillStyle = baseGrad;
        roundRectPath(ctx, bx, by, bw, bh, bh * 0.36);
        ctx.fill();
        ctx.fillStyle = shadeHex(obj, -44);
        roundRectPath(ctx, W / 2 - lw * 0.08, by, lw * 0.16, bh * 0.38, 4);
        ctx.fill();
        ctx.restore();
        return true;
      }

      // Mockuuups-style 3/4 Isometric Open MacBook
      const lidFront: QuadPoints = [
        { x: W * 0.25, y: H * 0.13 },
        { x: W * 0.80, y: H * 0.19 },
        { x: W * 0.77, y: H * 0.65 },
        { x: W * 0.22, y: H * 0.56 },
      ];
      const deckTop: QuadPoints = [
        lidFront[3],
        lidFront[2],
        { x: W * 0.60, y: H * 0.86 },
        { x: W * 0.07, y: H * 0.73 },
      ];
      const deckDrop = H * 0.028;

      ctx.save();
      // Ground ambient shadow beneath angled base deck
      if (sh > 0.01) {
        applyShadow(ctx, W * 0.055, W * 0.01, H * 0.032, 0.26, sh);
        ctx.beginPath();
        ctx.moveTo(deckTop[0].x, deckTop[0].y + deckDrop);
        deckTop.slice(1).forEach((p) => ctx.lineTo(p.x, p.y + deckDrop));
        ctx.closePath();
        ctx.fillStyle = shadeHex(obj, -36);
        ctx.fill();
        clearShadow(ctx);
      }

      // Extruded metallic screen lid back thickness
      drawExtrudedMetallicShell(ctx, lidFront, W * 0.014, -H * 0.008, 0.032, 0.044, obj, W, H, 0, 8);

      // Front glass lid bezel + warped 16:10 display
      tracePerspectiveRoundedRect(ctx, lidFront, 0.032, 0.044, 10);
      ctx.fillStyle = "#0F1115";
      ctx.fill();
      ctx.strokeStyle = shadeHex(obj, 28);
      ctx.lineWidth = Math.max(1, W * 0.0022);
      ctx.stroke();

      const screenQuad = insetQuad(lidFront, 0.032, 0.045);
      const art = buildPreparedArtwork(sourceImage, W * 0.78, H * 0.56, custom, "screen");
      ctx.save();
      tracePerspectiveRoundedRect(ctx, screenQuad, 0.014, 0.02, 8);
      ctx.clip();
      drawPerspectiveQuad(ctx, art, screenQuad, 12);

      // Webcam notch mapped to top-center of screen
      const n0 = mapQuad(screenQuad, 0.44, 0);
      const n1 = mapQuad(screenQuad, 0.56, 0);
      const n2 = mapQuad(screenQuad, 0.555, 0.046);
      const n3 = mapQuad(screenQuad, 0.445, 0.046);
      ctx.fillStyle = "#0B0C10";
      ctx.beginPath();
      ctx.moveTo(n0.x, n0.y);
      ctx.lineTo(n1.x, n1.y);
      ctx.lineTo(n2.x, n2.y);
      ctx.lineTo(n3.x, n3.y);
      ctx.closePath();
      ctx.fill();

      const sheen = ctx.createLinearGradient(screenQuad[0].x, screenQuad[0].y, screenQuad[2].x, screenQuad[2].y);
      sheen.addColorStop(0, `rgba(255,255,255,${(0.13 * sh).toFixed(3)})`);
      sheen.addColorStop(0.45, "rgba(255,255,255,0)");
      ctx.globalCompositeOperation = "screen";
      ctx.fillStyle = sheen;
      ctx.fillRect(0, 0, W, H);
      ctx.restore();

      // Extruded aluminum front & right chassis walls of keyboard deck
      const drawQuadPoly = (q: QuadPoints, fill: string | CanvasGradient) => {
        ctx.beginPath();
        ctx.moveTo(q[0].x, q[0].y);
        ctx.lineTo(q[1].x, q[1].y);
        ctx.lineTo(q[2].x, q[2].y);
        ctx.lineTo(q[3].x, q[3].y);
        ctx.closePath();
        ctx.fillStyle = fill;
        ctx.fill();
      };

      // Front edge wall
      const frontEdge: QuadPoints = [
        deckTop[3],
        deckTop[2],
        { x: deckTop[2].x, y: deckTop[2].y + deckDrop },
        { x: deckTop[3].x, y: deckTop[3].y + deckDrop },
      ];
      const frontWallGrad = ctx.createLinearGradient(deckTop[3].x, deckTop[3].y, deckTop[2].x, deckTop[2].y);
      frontWallGrad.addColorStop(0, shadeHex(obj, -26));
      frontWallGrad.addColorStop(0.5, shadeHex(obj, -8));
      frontWallGrad.addColorStop(1, shadeHex(obj, -32));
      drawQuadPoly(frontEdge, frontWallGrad);

      // Right side wall
      const rightEdge: QuadPoints = [
        deckTop[2],
        deckTop[1],
        { x: deckTop[1].x, y: deckTop[1].y + deckDrop * 0.85 },
        { x: deckTop[2].x, y: deckTop[2].y + deckDrop },
      ];
      drawQuadPoly(rightEdge, shadeHex(obj, -38));

      // Top brushed aluminum deck surface
      const deckGrad = ctx.createLinearGradient(deckTop[0].x, deckTop[0].y, deckTop[2].x, deckTop[2].y);
      deckGrad.addColorStop(0, shadeHex(obj, 12));
      deckGrad.addColorStop(1, shadeHex(obj, -10));
      drawQuadPoly(deckTop, deckGrad);

      // Recessed dark keyboard well + key rows
      const kbQuad: QuadPoints = [
        mapQuad(deckTop, 0.11, 0.10),
        mapQuad(deckTop, 0.89, 0.10),
        mapQuad(deckTop, 0.89, 0.56),
        mapQuad(deckTop, 0.11, 0.56),
      ];
      drawQuadPoly(kbQuad, "#1B1E24");
      ctx.strokeStyle = "rgba(255,255,255,0.08)";
      ctx.lineWidth = Math.max(1, W * 0.0018);
      for (let r = 1; r < 5; r++) {
        const a = mapQuad(kbQuad, 0, r / 5);
        const b = mapQuad(kbQuad, 1, r / 5);
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
        ctx.stroke();
      }
      for (let c = 1; c < 11; c++) {
        const a = mapQuad(kbQuad, c / 11, 0);
        const b = mapQuad(kbQuad, c / 11, 1);
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
        ctx.stroke();
      }

      // Trackpad recess
      const tpQuad: QuadPoints = [
        mapQuad(deckTop, 0.34, 0.64),
        mapQuad(deckTop, 0.66, 0.64),
        mapQuad(deckTop, 0.66, 0.92),
        mapQuad(deckTop, 0.34, 0.92),
      ];
      drawQuadPoly(tpQuad, shadeHex(obj, -16));
      ctx.strokeStyle = shadeHex(obj, -32);
      ctx.lineWidth = 1;
      ctx.stroke();

      // Hinge dark bar
      const h0 = mapQuad(deckTop, 0.12, 0.01);
      const h1 = mapQuad(deckTop, 0.88, 0.01);
      ctx.strokeStyle = "#16181D";
      ctx.lineWidth = Math.max(4, H * 0.012);
      ctx.beginPath();
      ctx.moveTo(h0.x, h0.y);
      ctx.lineTo(h1.x, h1.y);
      ctx.stroke();

      // Thumb notch on front lip
      const tn0 = mapQuad(frontEdge, 0.42, 0.25);
      const tn1 = mapQuad(frontEdge, 0.58, 0.25);
      ctx.strokeStyle = shadeHex(obj, -52);
      ctx.lineWidth = Math.max(2.5, H * 0.007);
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(tn0.x, tn0.y);
      ctx.lineTo(tn1.x, tn1.y);
      ctx.stroke();

      ctx.restore();
      return true;
    }

    case "tablet-slate": {
      if (custom.angle === "front") {
        const tw = W * 0.74;
        const th = tw * 0.74;
        const tx = (W - tw) / 2;
        const ty = (H - th) / 2;
        const br = tw * 0.048;

        ctx.save();
        applyShadow(ctx, W * 0.055, 0, H * 0.032, 0.26, sh);
        roundRectPath(ctx, tx, ty, tw, th, br);
        ctx.fillStyle = obj;
        ctx.fill();
        clearShadow(ctx);
        roundRectPath(ctx, tx + 3, ty + 3, tw - 6, th - 6, br - 2);
        ctx.fillStyle = "#0D0E12";
        ctx.fill();

        const pad = tw * 0.042;
        const sx = tx + pad;
        const sy = ty + pad;
        const sw = tw - pad * 2;
        const shh = th - pad * 2;
        const art = buildPreparedArtwork(sourceImage, sw * 1.2, shh * 1.2, custom, "screen");
        ctx.save();
        roundRectPath(ctx, sx, sy, sw, shh, br * 0.55);
        ctx.clip();
        ctx.drawImage(art, sx, sy, sw, shh);
        const g = ctx.createLinearGradient(sx, sy, sx + sw, sy + shh);
        g.addColorStop(0, `rgba(255,255,255,${(0.13 * sh).toFixed(3)})`);
        g.addColorStop(0.45, "rgba(255,255,255,0)");
        ctx.globalCompositeOperation = "screen";
        ctx.fillStyle = g;
        ctx.fillRect(sx, sy, sw, shh);
        ctx.restore();
        ctx.restore();
        return true;
      }

      // Mockuuups-style Floating 3/4 Isometric iPad
      const outer: QuadPoints = [
        { x: W * 0.20, y: H * 0.19 },
        { x: W * 0.80, y: H * 0.11 },
        { x: W * 0.83, y: H * 0.76 },
        { x: W * 0.14, y: H * 0.83 },
      ];
      const inner = insetQuad(outer, 0.044, 0.054);
      const tex = W * 0.019;
      const tey = H * 0.030;

      ctx.save();
      drawExtrudedMetallicShell(ctx, outer, tex, tey, 0.06, 0.075, obj, W, H, sh, 12);

      // Right-side volume keys + bottom USB-C
      const v0 = mapQuad(outer, 1.0, 0.18);
      const v1 = mapQuad(outer, 1.0, 0.30);
      ctx.strokeStyle = shadeHex(obj, -46);
      ctx.lineWidth = Math.max(3.5, W * 0.0085);
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(v0.x + tex * 0.55, v0.y + tey * 0.55);
      ctx.lineTo(v1.x + tex * 0.55, v1.y + tey * 0.55);
      ctx.stroke();

      const u0 = mapQuad(outer, 0.45, 1.0);
      const u1 = mapQuad(outer, 0.55, 1.0);
      ctx.strokeStyle = "#181A20";
      ctx.lineWidth = Math.max(3.5, W * 0.009);
      ctx.beginPath();
      ctx.moveTo(u0.x + tex * 0.52, u0.y + tey * 0.52);
      ctx.lineTo(u1.x + tex * 0.52, u1.y + tey * 0.52);
      ctx.stroke();

      tracePerspectiveRoundedRect(ctx, outer, 0.06, 0.075, 10);
      ctx.fillStyle = "#0D0E12";
      ctx.fill();
      ctx.strokeStyle = shadeHex(obj, 34);
      ctx.lineWidth = Math.max(1.2, W * 0.0025);
      ctx.stroke();

      const art = buildPreparedArtwork(sourceImage, W * 0.75, H * 0.65, custom, "screen");
      ctx.save();
      tracePerspectiveRoundedRect(ctx, inner, 0.038, 0.048, 10);
      ctx.clip();
      drawPerspectiveQuad(ctx, art, inner, 12);

      const g = ctx.createLinearGradient(inner[0].x, inner[0].y, inner[2].x, inner[2].y);
      g.addColorStop(0, `rgba(255,255,255,${(0.14 * sh).toFixed(3)})`);
      g.addColorStop(0.5, "rgba(255,255,255,0)");
      ctx.globalCompositeOperation = "screen";
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, W, H);
      ctx.restore();
      ctx.restore();
      return true;
    }

    case "browser-frame": {
      const darkBar = isDarkColor(obj);
      if (custom.angle === "front") {
        const bw = W * 0.82;
        const bh = H * 0.76;
        const bx = (W - bw) / 2;
        const by = (H - bh) / 2;
        const barH = Math.max(24, bh * 0.095);

        ctx.save();
        applyShadow(ctx, W * 0.05, 0, H * 0.032, 0.24, sh);
        roundRectPath(ctx, bx, by, bw, bh, W * 0.012);
        ctx.fillStyle = obj;
        ctx.fill();
        clearShadow(ctx);

        ctx.save();
        roundRectPath(ctx, bx, by, bw, bh, W * 0.012);
        ctx.clip();
        ctx.fillStyle = obj;
        ctx.fillRect(bx, by, bw, barH);
        ctx.fillStyle = darkBar ? "rgba(255,255,255,0.12)" : "rgba(17,18,20,0.10)";
        ctx.fillRect(bx, by + barH - 1, bw, 1);

        const dotY = by + barH / 2;
        const dotR = Math.max(2.5, barH * 0.13);
        [0, 1, 2].forEach((i) => {
          ctx.fillStyle = darkBar ? "rgba(255,255,255,0.35)" : "rgba(17,18,20,0.28)";
          ctx.beginPath();
          ctx.arc(bx + barH * 0.55 + i * (dotR * 3.4), dotY, dotR, 0, Math.PI * 2);
          ctx.fill();
        });
        ctx.fillStyle = darkBar ? "rgba(255,255,255,0.08)" : "rgba(17,18,20,0.05)";
        roundRectPath(ctx, bx + bw * 0.26, by + barH * 0.22, bw * 0.48, barH * 0.56, 4);
        ctx.fill();

        const art = buildPreparedArtwork(sourceImage, bw, bh - barH, custom, "screen");
        ctx.drawImage(art, bx, by + barH, bw, bh - barH);
        ctx.restore();

        roundRectPath(ctx, bx, by, bw, bh, W * 0.012);
        ctx.strokeStyle = darkBar ? "rgba(255,255,255,0.16)" : "rgba(17,18,20,0.14)";
        ctx.lineWidth = 1;
        ctx.stroke();
        ctx.restore();
        return true;
      }

      // Mockuuups-style 3/4 Floating Display Browser Slab with extruded chassis
      const slabOuter: QuadPoints = [
        { x: W * 0.14, y: H * 0.15 },
        { x: W * 0.84, y: H * 0.21 },
        { x: W * 0.86, y: H * 0.82 },
        { x: W * 0.11, y: H * 0.75 },
      ];
      const ex = W * 0.014;
      const ey = H * 0.022;

      ctx.save();
      drawExtrudedMetallicShell(ctx, slabOuter, ex, ey, 0.022, 0.03, obj, W, H, sh, 10);

      // Composite browser window + artwork on an offscreen canvas then warp seamlessly
      const comp = document.createElement("canvas");
      comp.width = Math.max(400, Math.round(W * 0.9));
      comp.height = Math.max(260, Math.round(H * 0.72));
      const cctx = comp.getContext("2d")!;
      const barH = Math.round(comp.height * 0.095);
      cctx.fillStyle = obj;
      cctx.fillRect(0, 0, comp.width, comp.height);
      cctx.fillStyle = darkBar ? "rgba(255,255,255,0.14)" : "rgba(17,18,20,0.12)";
      cctx.fillRect(0, barH - 1, comp.width, 1);

      const dotR = Math.max(3, barH * 0.13);
      [0, 1, 2].forEach((i) => {
        cctx.fillStyle = darkBar ? "rgba(255,255,255,0.38)" : "rgba(17,18,20,0.30)";
        cctx.beginPath();
        cctx.arc(barH * 0.55 + i * (dotR * 3.4), barH / 2, dotR, 0, Math.PI * 2);
        cctx.fill();
      });
      cctx.fillStyle = darkBar ? "rgba(255,255,255,0.09)" : "rgba(17,18,20,0.06)";
      roundRectPath(cctx, comp.width * 0.26, barH * 0.22, comp.width * 0.48, barH * 0.56, 4);
      cctx.fill();

      const art = buildPreparedArtwork(sourceImage, comp.width, comp.height - barH, custom, "screen");
      cctx.drawImage(art, 0, barH, comp.width, comp.height - barH);

      ctx.save();
      tracePerspectiveRoundedRect(ctx, slabOuter, 0.022, 0.03, 10);
      ctx.clip();
      drawPerspectiveQuad(ctx, comp, slabOuter, 12);
      const sheen = ctx.createLinearGradient(slabOuter[0].x, slabOuter[0].y, slabOuter[2].x, slabOuter[2].y);
      sheen.addColorStop(0, `rgba(255,255,255,${(0.1 * sh).toFixed(3)})`);
      sheen.addColorStop(0.4, "rgba(255,255,255,0)");
      ctx.globalCompositeOperation = "screen";
      ctx.fillStyle = sheen;
      ctx.fillRect(0, 0, W, H);
      ctx.restore();

      tracePerspectiveRoundedRect(ctx, slabOuter, 0.022, 0.03, 10);
      ctx.strokeStyle = darkBar ? "rgba(255,255,255,0.18)" : "rgba(17,18,20,0.14)";
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.restore();
      return true;
    }

    default:
      return false;
  }
}
