import test from "node:test";
import assert from "node:assert/strict";
import { TEMPLATES, getDefaultCustomization, resolveBackdrop } from "../lib/mockup/templates.ts";
import { computeArtworkRect, computeFittedStageRect, mapQuad, shadeHex } from "../lib/mockup/geometry.ts";
import { buildZipBytes, crc32 } from "../lib/mockup/zip.ts";
import { validateUploadFile, loadStoredPresets, saveStoredPresets } from "../lib/mockup/storage.ts";

test("template registry has 12 templates across 3 categories with Mockuuups defaults", () => {
  assert.equal(TEMPLATES.length, 12);
  assert.equal(TEMPLATES.filter((t) => t.category === "devices").length, 4);
  assert.equal(TEMPLATES.filter((t) => t.category === "print").length, 4);
  assert.equal(TEMPLATES.filter((t) => t.category === "merch").length, 4);

  const tee = TEMPLATES.find((t) => t.id === "tee-heavy")!;
  assert.equal(tee.defaultFit, "contain");
  assert.equal(tee.artworkComposition, "decal");

  const phone = TEMPLATES.find((t) => t.id === "phone-16")!;
  assert.deepEqual(phone.supportedAngles, ["isometric", "front"]);
  assert.equal(phone.defaultFit, "cover");
  assert.equal(phone.artworkComposition, "screen");

  const laptop = TEMPLATES.find((t) => t.id === "laptop-pro")!;
  assert.deepEqual(laptop.supportedAngles, ["isometric", "front"]);
});

test("backdrop cascade inherits globalBackdrop when null and preserves manual override", () => {
  const tpl = TEMPLATES[0];
  const base = getDefaultCustomization(tpl);
  assert.equal(base.backdropColor, null);
  assert.equal(resolveBackdrop(base, "#1E2228"), "#1E2228");
  const overridden = { ...base, backdropColor: "transparent" };
  assert.equal(resolveBackdrop(overridden, "#1E2228"), "transparent");
});

test("validateUploadFile rejects unsupported MIME types and files over 20 MB", () => {
  assert.equal(validateUploadFile({ name: "a.png", type: "image/png", size: 1024 }).ok, true);
  assert.equal(validateUploadFile({ name: "a.svg", type: "image/svg+xml", size: 512 }).ok, true);
  const badMime = validateUploadFile({ name: "doc.pdf", type: "application/pdf", size: 500 });
  assert.equal(badMime.ok, false);
  const tooBig = validateUploadFile({ name: "huge.png", type: "image/png", size: 21 * 1024 * 1024 });
  assert.equal(tooBig.ok, false);
});

test("computeArtworkRect respects cover, contain, scale, and offset", () => {
  const contain = computeArtworkRect(2000, 1000, 1000, 1000, "contain", 1, 0, 0);
  assert.equal(contain.w, 1000);
  assert.equal(contain.h, 500);
  assert.equal(contain.y, 250);

  const cover = computeArtworkRect(2000, 1000, 1000, 1000, "cover", 1, 0, 0);
  assert.equal(cover.w, 2000);
  assert.equal(cover.h, 1000);
  assert.equal(cover.x, -500);
});

test("mapQuad and shadeHex behave deterministically", () => {
  const q = [
    { x: 0, y: 0 },
    { x: 100, y: 0 },
    { x: 100, y: 200 },
    { x: 0, y: 200 },
  ] as const;
  assert.deepEqual(mapQuad(q, 0.5, 0.5), { x: 50, y: 100 });
  assert.equal(shadeHex("#000000", 16), "#101010");
});

test("buildZipBytes produces valid ZIP local header, EOCD signature, and CRC32", () => {
  const payload = new TextEncoder().encode("hello zmock-up");
  assert.equal(crc32(new TextEncoder().encode("123456789")), 0xcbf43926);
  const zip = buildZipBytes([{ name: "test.txt", data: payload }]);
  const view = new DataView(zip.buffer, zip.byteOffset, zip.byteLength);
  assert.equal(view.getUint32(0, true), 0x04034b50);
  assert.equal(view.getUint32(zip.length - 22, true), 0x06054b50);
  assert.equal(view.getUint16(zip.length - 12, true), 1);
});

test("storage loader recovers safely from corrupt JSON and throwing storage", () => {
  const corruptStorage = {
    getItem: () => "{broken-json",
    setItem: () => {
      throw new Error("QuotaExceededError");
    },
  };
  assert.deepEqual(loadStoredPresets(corruptStorage), {});
  assert.doesNotThrow(() => saveStoredPresets({}, corruptStorage));
});

test("storage loader sanitizes partial or type-corrupt preset fields safely", () => {
  const partialStorage = {
    getItem: () =>
      JSON.stringify({
        "phone-16": { objectColor: 123, scale: 999, angle: "invalid" },
        "laptop-pro": "not-an-object",
        "tee-heavy": { backdropColor: "transparent", offsetX: -5, shadowIntensity: 0.5 },
        "unknown-id": { objectColor: "#ffffff" },
      }),
    setItem: () => {},
  };
  const loaded = loadStoredPresets(partialStorage);
  assert.equal(loaded["phone-16"].objectColor, "#68708A");
  assert.equal(loaded["phone-16"].scale, 2);
  assert.equal(loaded["phone-16"].angle, "isometric");
  assert.equal(loaded["laptop-pro"], undefined);
  assert.equal(loaded["unknown-id"], undefined);
  assert.equal(loaded["tee-heavy"].backdropColor, "transparent");
  assert.equal(loaded["tee-heavy"].offsetX, -0.5);
  assert.equal(loaded["tee-heavy"].shadowIntensity, 0.5);
});

test("computeFittedStageRect centers non-4:3 templates without distortion inside 4:3 grid", () => {
  // 4:5 portrait inside 640x480 grid -> height 480, width 384, centered at x=128
  const portrait = computeFittedStageRect(640, 480, 1080, 1350);
  assert.equal(portrait.h, 480);
  assert.equal(portrait.w, 384);
  assert.equal(portrait.x, 128);
  assert.equal(portrait.y, 0);

  // 16:10 wide inside 640x480 grid -> width 640, height 400, centered at y=40
  const wide = computeFittedStageRect(640, 480, 1440, 900);
  assert.equal(wide.w, 640);
  assert.equal(wide.h, 400);
  assert.equal(wide.x, 0);
  assert.equal(wide.y, 40);
});
