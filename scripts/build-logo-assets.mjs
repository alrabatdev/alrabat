/**
 * Derives the web logo assets in public/logos from the 2026 brand kit
 * (src/updated-assets/Logo files).
 *
 * Every division lockup is the same artwork at a different raster scale, so
 * each one is split into its ALRABAT wordmark and its division sub-lockup and
 * re-rendered onto a shared canvas keyed off the wordmark width. That makes
 * all layers pixel-aligned, so Logo.tsx can stack them with `inset-0` and
 * cross-fade only the sub-lockup while the wordmark stays put.
 *
 * Run with: node scripts/build-logo-assets.mjs
 */
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import {
  decodePNG,
  encodePNG,
  alphaBBox,
  rowProfile,
  crop,
  resize,
  blank,
  composite,
} from "./lib-png.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const SRC = path.join(ROOT, "src/updated-assets/Logo files");
const OUT = path.join(ROOT, "public/logos");

// Normalised lockup canvas: wordmark width = 1400px, drawn at (0, 0).
const WORD_W = 1400;
const CANVAS_H = 352;

function bands(img) {
  const rows = rowProfile(img);
  const runs = [];
  let start = -1;
  for (let y = 0; y < img.height; y++) {
    if (rows[y] && start === -1) start = y;
    else if (!rows[y] && start !== -1) {
      runs.push([start, y - 1]);
      start = -1;
    }
  }
  if (start !== -1) runs.push([start, img.height - 1]);
  return runs;
}

/**
 * Slice a full lockup into a wordmark layer and a subtitle layer, both
 * rendered onto the shared WORD_W x CANVAS_H canvas so every layer of every
 * division lines up pixel-for-pixel.
 */
function normalise(file) {
  const img = decodePNG(file);
  const bb = alphaBBox(img);
  const [word, sub] = bands(img);
  const scale = WORD_W / bb.w;

  const wordSrc = crop(img, bb.x, word[0], bb.w, word[1] - word[0] + 1);
  const wordOut = resize(
    wordSrc,
    WORD_W,
    Math.max(1, Math.round(wordSrc.height * scale)),
  );

  const subSrc = crop(img, bb.x, sub[0], bb.w, sub[1] - sub[0] + 1);
  const subOut = resize(
    subSrc,
    WORD_W,
    Math.max(1, Math.round(subSrc.height * scale)),
  );
  const subTop = Math.round((sub[0] - word[0]) * scale);

  return {
    word: composite(blank(WORD_W, CANVAS_H), wordOut, 0, 0),
    subtitle: composite(blank(WORD_W, CANVAS_H), subOut, 0, subTop),
  };
}

function trimSquare(file, size) {
  const img = decodePNG(file);
  const bb = alphaBBox(img);
  const side = Math.max(bb.w, bb.h);
  const square = blank(side, side);
  composite(
    square,
    crop(img, bb.x, bb.y, bb.w, bb.h),
    Math.round((side - bb.w) / 2),
    Math.round((side - bb.h) / 2),
  );
  return resize(square, size, size);
}

const LOCKUPS = {
  "specialized-engineering": {
    color: `${SRC}/Alrabat SE/Alrabat SE Logo-01.png`,
    onDark: `${SRC}/Alrabat SE/Alrabat SE Logo-02.png`,
    icon: `${SRC}/Logo Icons/PNG/Alrabat SE.png`,
  },
  foundations: {
    color: `${SRC}/Divisions/Foundation/Alrabat Foundation.png`,
    onDark: `${SRC}/Divisions/Foundation/Alrabat Foundation Color & White.png`,
    icon: `${SRC}/Logo Icons/PNG/Alrabat Foundation.png`,
  },
  "ground-improvement": {
    color: `${SRC}/Divisions/Ground Improvement/Alrabat Ground Improvement.png`,
    onDark: `${SRC}/Divisions/Ground Improvement/Alrabat Ground Improvement with White.png`,
    icon: `${SRC}/Logo Icons/PNG/Alrabat Ground Improvement.png`,
  },
  infrastructure: {
    color: `${SRC}/Divisions/Infrastructure/Alrabat Infrastructure.png`,
    onDark: `${SRC}/Divisions/Infrastructure/Alrabat Infrastructure with  White.png`,
    icon: `${SRC}/Logo Icons/PNG/Alrabat Infrastructure.png`,
  },
  marine: {
    color: `${SRC}/Divisions/Marine/Alrabat Marine.png`,
    onDark: `${SRC}/Divisions/Marine/Alrabat Marine with White.png`,
    icon: `${SRC}/Logo Icons/PNG/Alrabat Marine.png`,
  },
};

for (const dir of ["word", "divisions", "icons"]) {
  fs.mkdirSync(path.join(OUT, dir), { recursive: true });
}

// The ALRABAT wordmark is identical across every lockup, so one pair of
// wordmark layers (dark-on-light and light-on-dark) serves all of them.
const reference = LOCKUPS["ground-improvement"];
encodePNG(normalise(reference.color).word, `${OUT}/word/alrabat-dark.png`);
encodePNG(normalise(reference.onDark).word, `${OUT}/word/alrabat-light.png`);

for (const [slug, files] of Object.entries(LOCKUPS)) {
  encodePNG(normalise(files.color).subtitle, `${OUT}/divisions/${slug}.png`);
  encodePNG(trimSquare(files.icon, 384), `${OUT}/icons/${slug}.png`);
}

console.log("done");
for (const dir of ["word", "divisions", "icons"]) {
  for (const f of fs.readdirSync(path.join(OUT, dir))) {
    const s = fs.statSync(path.join(OUT, dir, f));
    console.log(`  ${dir}/${f}  ${(s.size / 1024).toFixed(1)} KB`);
  }
}
