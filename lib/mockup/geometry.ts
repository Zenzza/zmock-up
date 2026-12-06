import type { FitMode, NormalizedPoint, QuadPoints } from "./types.ts";

export function mapQuad(quad: QuadPoints, u: number, v: number): NormalizedPoint {
  const [p0, p1, p2, p3] = quad;
  const tx = p0.x + (p1.x - p0.x) * u;
  const ty = p0.y + (p1.y - p0.y) * u;
  const bx = p3.x + (p2.x - p3.x) * u;
  const by = p3.y + (p2.y - p3.y) * u;
  return {
    x: tx + (bx - tx) * v,
    y: ty + (by - ty) * v,
  };
}

export function insetQuad(quad: QuadPoints, ux: number, uy: number): QuadPoints {
  return [
    mapQuad(quad, ux, uy),
    mapQuad(quad, 1 - ux, uy),
    mapQuad(quad, 1 - ux, 1 - uy),
    mapQuad(quad, ux, 1 - uy),
  ];
}

export function shiftQuad(quad: QuadPoints, dx: number, dy: number): QuadPoints {
  return [
    { x: quad[0].x + dx, y: quad[0].y + dy },
    { x: quad[1].x + dx, y: quad[1].y + dy },
    { x: quad[2].x + dx, y: quad[2].y + dy },
    { x: quad[3].x + dx, y: quad[3].y + dy },
  ];
}

export function shadeHex(hex: string, amount: number): string {
  if (!hex || !hex.startsWith("#") || hex.length !== 7) return "#888888";
  const r = Math.max(0, Math.min(255, Math.round(parseInt(hex.slice(1, 3), 16) + amount)));
  const g = Math.max(0, Math.min(255, Math.round(parseInt(hex.slice(3, 5), 16) + amount)));
  const b = Math.max(0, Math.min(255, Math.round(parseInt(hex.slice(5, 7), 16) + amount)));
  return `#${[r, g, b].map((v) => v.toString(16).padStart(2, "0")).join("")}`;
}

export function isDarkColor(hex: string): boolean {
  if (!hex || !hex.startsWith("#") || hex.length !== 7) return false;
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  return r * 0.299 + g * 0.587 + b * 0.114 < 135;
}

export function computeArtworkRect(
  srcW: number,
  srcH: number,
  dstW: number,
  dstH: number,
  fit: FitMode,
  scale: number,
  offsetX: number,
  offsetY: number,
): { x: number; y: number; w: number; h: number } {
  const safeSrcW = Math.max(1, srcW);
  const safeSrcH = Math.max(1, srcH);
  const srcRatio = safeSrcW / safeSrcH;
  const dstRatio = dstW / dstH;
  let w: number;
  let h: number;

  if (fit === "cover") {
    if (srcRatio > dstRatio) {
      h = dstH;
      w = h * srcRatio;
    } else {
      w = dstW;
      h = w / srcRatio;
    }
  } else if (srcRatio > dstRatio) {
    w = dstW;
    h = w / srcRatio;
  } else {
    h = dstH;
    w = h * srcRatio;
  }

  w *= scale;
  h *= scale;
  const x = (dstW - w) / 2 + offsetX * dstW;
  const y = (dstH - h) / 2 + offsetY * dstH;
  return { x, y, w, h };
}

export function computeFittedStageRect(
  canvasW: number,
  canvasH: number,
  baseW: number,
  baseH: number,
): { x: number; y: number; w: number; h: number } {
  const baseRatio = baseW / Math.max(1, baseH);
  const canvasRatio = canvasW / Math.max(1, canvasH);
  if (canvasRatio > baseRatio) {
    const h = canvasH;
    const w = Math.round(h * baseRatio);
    return { x: Math.round((canvasW - w) / 2), y: 0, w, h };
  }
  const w = canvasW;
  const h = Math.round(w / baseRatio);
  return { x: 0, y: Math.round((canvasH - h) / 2), w, h };
}

export function roundRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
): void {
  const rr = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.arcTo(x + w, y, x + w, y + h, rr);
  ctx.arcTo(x + w, y + h, x, y + h, rr);
  ctx.arcTo(x, y + h, x, y, rr);
  ctx.arcTo(x, y, x + w, y, rr);
  ctx.closePath();
}

export function tracePerspectiveRoundedRect(
  ctx: CanvasRenderingContext2D,
  quad: QuadPoints,
  rx = 0.12,
  ry = 0.06,
  segs = 10,
): void {
  const pts: NormalizedPoint[] = [];
  const addArc = (cu: number, cv: number, a0: number, a1: number) => {
    for (let i = 0; i <= segs; i++) {
      const a = a0 + (a1 - a0) * (i / segs);
      pts.push(mapQuad(quad, cu + Math.cos(a) * rx, cv + Math.sin(a) * ry));
    }
  };
  addArc(1 - rx, ry, -Math.PI / 2, 0);
  addArc(1 - rx, 1 - ry, 0, Math.PI / 2);
  addArc(rx, 1 - ry, Math.PI / 2, Math.PI);
  addArc(rx, ry, Math.PI, Math.PI * 1.5);
  ctx.beginPath();
  ctx.moveTo(pts[0].x, pts[0].y);
  for (let i = 1; i < pts.length; i++) {
    ctx.lineTo(pts[i].x, pts[i].y);
  }
  ctx.closePath();
}

export function drawPerspectiveQuad(
  ctx: CanvasRenderingContext2D,
  img: HTMLCanvasElement,
  pts: QuadPoints,
  segs = 12,
): void {
  const iw = img.width;
  const ih = img.height;

  const drawTri = (
    s0: NormalizedPoint,
    s1: NormalizedPoint,
    s2: NormalizedPoint,
    d0: NormalizedPoint,
    d1: NormalizedPoint,
    d2: NormalizedPoint,
  ) => {
    // Expand clip triangle 0.75px outward from centroid to prevent Canvas 2D subpixel seams
    const cx = (d0.x + d1.x + d2.x) / 3;
    const cy = (d0.y + d1.y + d2.y) / 3;
    const expand = (p: NormalizedPoint): NormalizedPoint => {
      const dx = p.x - cx;
      const dy = p.y - cy;
      const len = Math.hypot(dx, dy) || 1;
      return { x: p.x + (dx / len) * 0.75, y: p.y + (dy / len) * 0.75 };
    };
    const e0 = expand(d0);
    const e1 = expand(d1);
    const e2 = expand(d2);

    ctx.save();
    ctx.beginPath();
    ctx.moveTo(e0.x, e0.y);
    ctx.lineTo(e1.x, e1.y);
    ctx.lineTo(e2.x, e2.y);
    ctx.closePath();
    ctx.clip();

    const denom = (s0.x - s2.x) * (s1.y - s2.y) - (s1.x - s2.x) * (s0.y - s2.y);
    if (Math.abs(denom) < 1e-6) {
      ctx.restore();
      return;
    }
    const a = ((d0.x - d2.x) * (s1.y - s2.y) - (d1.x - d2.x) * (s0.y - s2.y)) / denom;
    const b = ((d1.x - d2.x) * (s0.x - s2.x) - (d0.x - d2.x) * (s1.x - s2.x)) / denom;
    const c = d0.x - a * s0.x - b * s0.y;
    const d = ((d0.y - d2.y) * (s1.y - s2.y) - (d1.y - d2.y) * (s0.y - s2.y)) / denom;
    const e = ((d1.y - d2.y) * (s0.x - s2.x) - (d0.y - d2.y) * (s1.x - s2.x)) / denom;
    const f = d0.y - d * s0.x - e * s0.y;
    ctx.transform(a, d, b, e, c, f);
    ctx.drawImage(img, 0, 0);
    ctx.restore();
  };

  for (let y = 0; y < segs; y++) {
    for (let x = 0; x < segs; x++) {
      const u0 = x / segs;
      const u1 = (x + 1) / segs;
      const v0 = y / segs;
      const v1 = (y + 1) / segs;
      const d00 = mapQuad(pts, u0, v0);
      const d10 = mapQuad(pts, u1, v0);
      const d11 = mapQuad(pts, u1, v1);
      const d01 = mapQuad(pts, u0, v1);
      const s00 = { x: u0 * iw, y: v0 * ih };
      const s10 = { x: u1 * iw, y: v0 * ih };
      const s11 = { x: u1 * iw, y: v1 * ih };
      const s01 = { x: u0 * iw, y: v1 * ih };
      drawTri(s00, s10, s11, d00, d10, d11);
      drawTri(s00, s11, s01, d00, d11, d01);
    }
  }
}
