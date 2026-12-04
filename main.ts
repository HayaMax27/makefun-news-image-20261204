// THE WORLD TODAY — a front page of Friday 4 December 2026, drawn entirely in code.
// Node 22, standard library only. Deterministic: two runs write byte-identical PNGs.
// Run: mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { deflateSync } from 'node:zlib';
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

// ---------- PNG encoding (hand-rolled, deterministic) ----------

const CRC_TABLE: Uint32Array = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c >>> 0;
  }
  return t;
})();

function crc32(buf: Uint8Array): number {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) c = CRC_TABLE[(c ^ buf[i]!) & 0xff]! ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function chunk(type: string, data: Uint8Array): Buffer {
  const out = Buffer.alloc(12 + data.length);
  out.writeUInt32BE(data.length, 0);
  out.write(type, 4, 'ascii');
  Buffer.from(data).copy(out, 8);
  out.writeUInt32BE(crc32(Buffer.concat([Buffer.from(type, 'ascii'), Buffer.from(data)])), 8 + data.length);
  return out;
}

function encodePNG(w: number, h: number, rgb: Uint8Array): Buffer {
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(w, 0);
  ihdr.writeUInt32BE(h, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 2; // colour type RGB
  const raw = Buffer.alloc(h * (1 + w * 3));
  for (let y = 0; y < h; y++) {
    raw[y * (1 + w * 3)] = 0; // filter: none
    Buffer.from(rgb.subarray(y * w * 3, (y + 1) * w * 3)).copy(raw, y * (1 + w * 3) + 1);
  }
  const idat = deflateSync(raw, { level: 9 });
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', ihdr),
    chunk('IDAT', idat),
    chunk('IEND', new Uint8Array(0)),
  ]);
}

// ---------- 5x7 bitmap font (uppercase, digits, punctuation) ----------

type Glyph = [string, string, string, string, string, string, string];
const FONT: Record<string, Glyph> = {
  A: ['01110', '10001', '10001', '11111', '10001', '10001', '10001'],
  B: ['11110', '10001', '10001', '11110', '10001', '10001', '11110'],
  C: ['01110', '10001', '10000', '10000', '10000', '10001', '01110'],
  D: ['11110', '10001', '10001', '10001', '10001', '10001', '11110'],
  E: ['11111', '10000', '10000', '11110', '10000', '10000', '11111'],
  F: ['11111', '10000', '10000', '11110', '10000', '10000', '10000'],
  G: ['01110', '10001', '10000', '10111', '10001', '10001', '01111'],
  H: ['10001', '10001', '10001', '11111', '10001', '10001', '10001'],
  I: ['01110', '00100', '00100', '00100', '00100', '00100', '01110'],
  J: ['00111', '00010', '00010', '00010', '00010', '10010', '01100'],
  K: ['10001', '10010', '10100', '11000', '10100', '10010', '10001'],
  L: ['10000', '10000', '10000', '10000', '10000', '10000', '11111'],
  M: ['10001', '11011', '10101', '10101', '10001', '10001', '10001'],
  N: ['10001', '11001', '10101', '10011', '10001', '10001', '10001'],
  O: ['01110', '10001', '10001', '10001', '10001', '10001', '01110'],
  P: ['11110', '10001', '10001', '11110', '10000', '10000', '10000'],
  Q: ['01110', '10001', '10001', '10001', '10101', '10010', '01101'],
  R: ['11110', '10001', '10001', '11110', '10100', '10010', '10001'],
  S: ['01111', '10000', '10000', '01110', '00001', '00001', '11110'],
  T: ['11111', '00100', '00100', '00100', '00100', '00100', '00100'],
  U: ['10001', '10001', '10001', '10001', '10001', '10001', '01110'],
  V: ['10001', '10001', '10001', '10001', '10001', '01010', '00100'],
  W: ['10001', '10001', '10001', '10101', '10101', '11011', '10001'],
  X: ['10001', '10001', '01010', '00100', '01010', '10001', '10001'],
  Y: ['10001', '10001', '01010', '00100', '00100', '00100', '00100'],
  Z: ['11111', '00001', '00010', '00100', '01000', '10000', '11111'],
  '0': ['01110', '10001', '10011', '10101', '11001', '10001', '01110'],
  '1': ['00100', '01100', '00100', '00100', '00100', '00100', '01110'],
  '2': ['01110', '10001', '00001', '00110', '01000', '10000', '11111'],
  '3': ['11110', '00001', '00001', '01110', '00001', '00001', '11110'],
  '4': ['00010', '00110', '01010', '10010', '11111', '00010', '00010'],
  '5': ['11111', '10000', '11110', '00001', '00001', '10001', '01110'],
  '6': ['00110', '01000', '10000', '11110', '10001', '10001', '01110'],
  '7': ['11111', '00001', '00010', '00100', '01000', '01000', '01000'],
  '8': ['01110', '10001', '10001', '01110', '10001', '10001', '01110'],
  '9': ['01110', '10001', '10001', '01111', '00001', '00010', '01100'],
  ' ': ['00000', '00000', '00000', '00000', '00000', '00000', '00000'],
  '.': ['00000', '00000', '00000', '00000', '00000', '01100', '01100'],
  ',': ['00000', '00000', '00000', '00000', '01100', '00100', '01000'],
  ':': ['00000', '01100', '01100', '00000', '01100', '01100', '00000'],
  ';': ['00000', '01100', '01100', '00000', '01100', '00100', '01000'],
  "'": ['00100', '00100', '01000', '00000', '00000', '00000', '00000'],
  '!': ['00100', '00100', '00100', '00100', '00100', '00000', '00100'],
  '?': ['01110', '10001', '00001', '00110', '00100', '00000', '00100'],
  '-': ['00000', '00000', '00000', '01110', '00000', '00000', '00000'],
  '(': ['00010', '00100', '01000', '01000', '01000', '00100', '00010'],
  ')': ['01000', '00100', '00010', '00010', '00010', '00100', '01000'],
  '/': ['00001', '00010', '00010', '00100', '01000', '01000', '10000'],
  '%': ['11001', '11010', '00010', '00100', '01000', '01011', '10011'],
  '&': ['01100', '10010', '10100', '01000', '10101', '10010', '01101'],
  $: ['00100', '01111', '10100', '01110', '00101', '11110', '00100'],
  '=': ['00000', '00000', '11111', '00000', '11111', '00000', '00000'],
  '+': ['00000', '00100', '00100', '11111', '00100', '00100', '00000'],
  '"': ['01010', '01010', '00000', '00000', '00000', '00000', '00000'],
  '\u2022': ['00000', '00000', '01110', '01110', '01110', '00000', '00000'],
};

// ---------- canvas ----------

type RGB = [number, number, number];
const PAPER: RGB = [246, 241, 227];
const INK: RGB = [24, 24, 24];
const RED: RGB = [178, 34, 22];
const NAVY: RGB = [18, 50, 78];
const BLUE: RGB = [29, 78, 137];
const TEAL: RGB = [15, 118, 110];
const GOLD: RGB = [232, 163, 61];
const WHITE: RGB = [255, 255, 255];
const GREY: RGB = [110, 105, 92];

class Canvas {
  w: number;
  h: number;
  data: Uint8Array;
  constructor(w: number, h: number, bg: RGB) {
    this.w = w;
    this.h = h;
    this.data = new Uint8Array(w * h * 3);
    this.fillRect(0, 0, w, h, bg);
  }
  px(x: number, y: number, c: RGB): void {
    if (x < 0 || y < 0 || x >= this.w || y >= this.h) return;
    const i = (y * this.w + x) * 3;
    this.data[i] = c[0];
    this.data[i + 1] = c[1];
    this.data[i + 2] = c[2];
  }
  fillRect(x: number, y: number, w: number, h: number, c: RGB): void {
    for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) this.px(i, j, c);
  }
  rect(x: number, y: number, w: number, h: number, c: RGB, t = 1): void {
    this.fillRect(x, y, w, t, c);
    this.fillRect(x, y + h - t, w, t, c);
    this.fillRect(x, y, t, h, c);
    this.fillRect(x + w - t, y, t, h, c);
  }
  hline(x: number, y: number, w: number, c: RGB, t = 1): void {
    this.fillRect(x, y, w, t, c);
  }
  line(x0: number, y0: number, x1: number, y1: number, c: RGB, t = 1): void {
    const dx = Math.abs(x1 - x0);
    const dy = -Math.abs(y1 - y0);
    const sx = x0 < x1 ? 1 : -1;
    const sy = y0 < y1 ? 1 : -1;
    let err = dx + dy;
    let x = x0;
    let y = y0;
    for (;;) {
      this.fillRect(x - Math.floor(t / 2), y - Math.floor(t / 2), t, t, c);
      if (x === x1 && y === y1) break;
      const e2 = 2 * err;
      if (e2 >= dy) {
        err += dy;
        x += sx;
      }
      if (e2 <= dx) {
        err += dx;
        y += sy;
      }
    }
  }
  disc(cx: number, cy: number, r: number, c: RGB): void {
    for (let y = -r; y <= r; y++) {
      const half = Math.floor(Math.sqrt(r * r - y * y));
      for (let x = -half; x <= half; x++) this.px(cx + x, cy + y, c);
    }
  }
  ring(cx: number, cy: number, r: number, c: RGB, t = 3): void {
    for (let a = 0; a < 360; a += 1) {
      const rad = (a * Math.PI) / 180;
      for (let k = 0; k < t; k++) {
        this.px(Math.round(cx + (r - k) * Math.cos(rad)), Math.round(cy + (r - k) * Math.sin(rad)), c);
      }
    }
  }
  text(str: string, x: number, y: number, scale: number, c: RGB): void {
    const s = str.toUpperCase();
    let cx = x;
    for (const ch of s) {
      const g = FONT[ch] ?? FONT['?']!;
      for (let r = 0; r < 7; r++) {
        const row = g[r]!;
        for (let col = 0; col < 5; col++) {
          if (row[col] === '1') this.fillRect(cx + col * scale, y + r * scale, scale, scale, c);
        }
      }
      cx += 6 * scale;
    }
  }
  textWidth(str: string, scale: number): number {
    return str.length * 6 * scale - scale;
  }
  centerText(str: string, cx: number, y: number, scale: number, c: RGB): void {
    this.text(str, cx - Math.floor(this.textWidth(str, scale) / 2), y, scale, c);
  }
  wrap(str: string, maxW: number, scale: number): string[] {
    const words = str.split(' ');
    const lines: string[] = [];
    let cur = '';
    for (const w of words) {
      const next = cur ? cur + ' ' + w : w;
      if (this.textWidth(next, scale) <= maxW) {
        cur = next;
      } else {
        if (cur) lines.push(cur);
        cur = w;
      }
    }
    if (cur) lines.push(cur);
    return lines;
  }
}

// ---------- pictograms (drawn in a square box at ox, oy, size s) ----------

function iconChip(cv: Canvas, ox: number, oy: number, s: number, c: RGB): void {
  const m = Math.floor(s * 0.18);
  cv.rect(ox + m, oy + m, s - 2 * m, s - 2 * m, c, 4);
  cv.rect(ox + Math.floor(s * 0.36), oy + Math.floor(s * 0.36), Math.floor(s * 0.28), Math.floor(s * 0.28), c, 3);
  const pin = Math.floor(s * 0.09);
  const gap = Math.floor((s - 2 * m - 3 * pin) / 4);
  for (let i = 0; i < 3; i++) {
    const p = ox + m + gap + i * (pin + gap);
    cv.fillRect(p, oy + 2, pin, m - 2, c);
    cv.fillRect(p, oy + s - m, pin, m - 2, c);
    cv.fillRect(ox + 2, oy + m + gap + i * (pin + gap), m - 2, pin, c);
    cv.fillRect(ox + s - m, oy + m + gap + i * (pin + gap), m - 2, pin, c);
  }
}

function iconParliament(cv: Canvas, ox: number, oy: number, s: number, c: RGB): void {
  const base = oy + Math.floor(s * 0.78);
  cv.fillRect(ox + Math.floor(s * 0.08), base, Math.floor(s * 0.84), Math.floor(s * 0.06), c);
  cv.fillRect(ox + Math.floor(s * 0.14), base - Math.floor(s * 0.05), Math.floor(s * 0.72), Math.floor(s * 0.05), c);
  const colW = Math.floor(s * 0.07);
  const colH = Math.floor(s * 0.34);
  const top = base - Math.floor(s * 0.05) - colH;
  for (let i = 0; i < 4; i++) {
    const cx = ox + Math.floor(s * 0.2) + i * Math.floor(s * 0.2);
    cv.fillRect(cx, top, colW, colH, c);
  }
  // pediment: triangle outline via lines
  cv.line(ox + Math.floor(s * 0.12), top, ox + Math.floor(s * 0.5), top - Math.floor(s * 0.2), c, 4);
  cv.line(ox + Math.floor(s * 0.88), top, ox + Math.floor(s * 0.5), top - Math.floor(s * 0.2), c, 4);
  cv.fillRect(ox + Math.floor(s * 0.12), top - 3, Math.floor(s * 0.76), 4, c);
  cv.disc(ox + Math.floor(s * 0.5), top - Math.floor(s * 0.2), Math.floor(s * 0.06), c);
}

function iconDocument(cv: Canvas, ox: number, oy: number, s: number, c: RGB): void {
  const m = Math.floor(s * 0.2);
  cv.rect(ox + m, oy + Math.floor(s * 0.1), s - 2 * m, Math.floor(s * 0.72), c, 4);
  const lx = ox + m + Math.floor(s * 0.1);
  const lw = s - 2 * m - Math.floor(s * 0.2);
  for (let i = 0; i < 3; i++) {
    cv.fillRect(lx, oy + Math.floor(s * 0.26) + i * Math.floor(s * 0.13), lw, 4, c);
  }
  cv.disc(ox + s - m - Math.floor(s * 0.06), oy + Math.floor(s * 0.72), Math.floor(s * 0.11), c);
  cv.fillRect(ox + s - m - Math.floor(s * 0.06) - 2, oy + Math.floor(s * 0.72), 4, Math.floor(s * 0.12), c);
}

function iconMagnifier(cv: Canvas, ox: number, oy: number, s: number, c: RGB): void {
  const cx = ox + Math.floor(s * 0.42);
  const cy = oy + Math.floor(s * 0.42);
  const r = Math.floor(s * 0.26);
  cv.ring(cx, cy, r, c, 5);
  cv.line(cx + Math.floor(r * 0.7), cy + Math.floor(r * 0.7), ox + s - Math.floor(s * 0.08), oy + s - Math.floor(s * 0.08), c, 5);
  cv.disc(cx, cy, Math.floor(s * 0.05), c);
}

function iconQuake(cv: Canvas, ox: number, oy: number, s: number, c: RGB): void {
  const pts: [number, number][] = [
    [0.08, 0.5], [0.24, 0.5], [0.32, 0.28], [0.42, 0.66], [0.52, 0.3], [0.62, 0.62], [0.7, 0.42], [0.78, 0.5], [0.92, 0.5],
  ];
  for (let i = 0; i < pts.length - 1; i++) {
    cv.line(
      ox + Math.floor(pts[i]![0] * s), oy + Math.floor(pts[i]![1] * s),
      ox + Math.floor(pts[i + 1]![0] * s), oy + Math.floor(pts[i + 1]![1] * s),
      c, 5,
    );
  }
  cv.line(ox + Math.floor(s * 0.2), oy + Math.floor(s * 0.82), ox + Math.floor(s * 0.45), oy + Math.floor(s * 0.82), c, 4);
  cv.line(ox + Math.floor(s * 0.55), oy + Math.floor(s * 0.82), ox + Math.floor(s * 0.8), oy + Math.floor(s * 0.82), c, 4);
}

function iconBowl(cv: Canvas, ox: number, oy: number, s: number, c: RGB): void {
  const cx = ox + Math.floor(s * 0.5);
  const cy = oy + Math.floor(s * 0.58);
  const r = Math.floor(s * 0.3);
  for (let a = 0; a <= 180; a += 2) {
    const rad = (a * Math.PI) / 180;
    cv.disc(Math.round(cx + r * Math.cos(rad)), Math.round(cy + r * Math.sin(rad) * 0.7), 3, c);
  }
  cv.fillRect(cx - r, cy - 2, 2 * r, 4, c);
  // steam: three wavy lines
  for (let i = -1; i <= 1; i++) {
    const sx = cx + i * Math.floor(s * 0.18);
    for (let y = 0; y < Math.floor(s * 0.22); y++) {
      const xx = sx + Math.round(3 * Math.sin((y / Math.max(1, Math.floor(s * 0.22))) * Math.PI * 2));
      cv.px(xx, oy + Math.floor(s * 0.34) - y, c);
      cv.px(xx + 1, oy + Math.floor(s * 0.34) - y, c);
    }
  }
}

// ---------- the front page ----------

const W = 1024;
const H = 1024;

interface Panel {
  kicker: string;
  headline: string;
  subs: string;
  accent: RGB;
  tint: RGB;
  icon: (cv: Canvas, ox: number, oy: number, s: number, c: RGB) => void;
}

const PANELS: Panel[] = [
  {
    kicker: 'UNITED STATES',
    headline: "TRUMP'S CHIP AND DEFENCE DAY",
    subs: 'TSMC FAB, THEN REAGAN KEYNOTE',
    accent: BLUE,
    tint: [219, 232, 245],
    icon: iconChip,
  },
  {
    kicker: 'INDIA',
    headline: "WOMEN'S QUOTA BILL PASSES",
    subs: '33% OF SEATS FROM 2029; LOK SABHA 850',
    accent: TEAL,
    tint: [209, 236, 232],
    icon: iconParliament,
  },
  {
    kicker: 'WASHINGTON',
    headline: "EPSTEIN BILL ON TRUMP'S DESK",
    subs: 'UNANIMOUS VOTE; SIGNING UNCERTAIN',
    accent: RED,
    tint: [246, 220, 216],
    icon: iconDocument,
  },
  {
    kicker: 'TECH - AI',
    headline: 'NVIDIA CHIEF GRILLED',
    subs: 'ON CHINA TIES; RESTORED BY TRUMP',
    accent: [90, 60, 140],
    tint: [232, 224, 245],
    icon: iconMagnifier,
  },
  {
    kicker: 'TURKEY',
    headline: 'M5.5 QUAKE SHAKES TURKEY',
    subs: 'FELT IN ANKARA, HOUSES DAMAGED',
    accent: [150, 90, 10],
    tint: [246, 232, 205],
    icon: iconQuake,
  },
  {
    kicker: 'AFRICA',
    headline: 'UN: FAMINE SIGNS FLASHING RED',
    subs: 'SUDAN, SOUTH SUDAN, SOMALIA NEED $2.8BN',
    accent: [120, 40, 40],
    tint: [242, 222, 214],
    icon: iconBowl,
  },
];

function drawPanel(cv: Canvas, p: Panel, x: number, y: number, w: number, h: number): void {
  cv.fillRect(x, y, w, h, WHITE);
  cv.rect(x, y, w, h, INK, 2);
  cv.fillRect(x, y, w, 5, p.accent);
  const pad = 16;
  const iconSize = 84;
  const iconX = x + w - pad - iconSize;
  const iconY = y + 14;
  cv.fillRect(iconX, iconY, iconSize, iconSize, p.tint);
  cv.rect(iconX, iconY, iconSize, iconSize, p.accent, 2);
  p.icon(cv, iconX, iconY, iconSize, p.accent);
  const tx = x + pad;
  const tw = w - 2 * pad - iconSize - 12;
  let cy = y + 16;
  cv.text(p.kicker, tx, cy, 2, p.accent);
  cy += 16 + 6;
  const headLines = cv.wrap(p.headline, tw, 3);
  for (const ln of headLines) {
    cv.text(ln, tx, cy, 3, INK);
    cy += 21 + 3;
  }
  cy += 2;
  const subLines = cv.wrap(p.subs, tw, 3);
  for (const ln of subLines) {
    cv.text(ln, tx, cy, 3, [70, 66, 58]);
    cy += 21 + 3;
  }
}

function compose(): Buffer {
  const cv = new Canvas(W, H, PAPER);

  // Masthead
  cv.centerText('THE WORLD TODAY', W / 2, 18, 7, INK);
  cv.hline(24, 76, W - 48, RED, 5);
  cv.hline(24, 86, W - 48, INK, 2);
  cv.centerText('FRIDAY 4 DECEMBER 2026', W / 2, 98, 4, RED);

  // Hero: El Nino
  const hy = 136;
  const hh = 198;
  cv.fillRect(24, hy, W - 48, hh, NAVY);
  cv.rect(24, hy, W - 48, hh, INK, 2);
  // sun + waves on the right
  const sunCx = 24 + (W - 48) - 108;
  const sunCy = hy + 78;
  cv.disc(sunCx, sunCy, 44, GOLD);
  for (let a = 0; a < 8; a++) {
    const rad = (a * Math.PI) / 4;
    cv.line(
      Math.round(sunCx + 54 * Math.cos(rad)), Math.round(sunCy + 54 * Math.sin(rad)),
      Math.round(sunCx + 70 * Math.cos(rad)), Math.round(sunCy + 70 * Math.sin(rad)),
      GOLD, 5,
    );
  }
  for (let r = 0; r < 3; r++) {
    const wy = hy + hh - 34 + r * 12;
    for (let x = W - 280; x < W - 24; x += 2) {
      const yy = wy + Math.round(4 * Math.sin((x / 38) * Math.PI * 2 + r));
      cv.px(x, yy, [120, 180, 220]);
      cv.px(x, yy + 1, [120, 180, 220]);
    }
  }
  const htx = 48;
  const htw = 700;
  let cy = hy + 16;
  cv.text('CLIMATE - THE BIG STORY', htx, cy, 2, GOLD);
  cy += 16 + 8;
  for (const ln of ['STRONGEST EL NINO', 'ON RECORD']) {
    cv.text(ln, htx, cy, 5, WHITE);
    cy += 35 + 5;
  }
  cy += 4;
  const heroSubs = [
    'WMO: PEAK DUE DEC-JAN, LASTS TO MARCH',
    'NOVEMBER: FIRST MONTH PAST 2C ABOVE',
    'PRE-INDUSTRIAL LEVELS',
  ];
  for (const ln of heroSubs) {
    cv.text(ln, htx, cy, 3, [214, 226, 238]);
    cy += 21 + 2;
  }

  // Grid: 2 columns x 3 rows
  const gx = 24;
  const gy = 342;
  const gw = W - 48;
  const gap = 16;
  const pw = Math.floor((gw - gap) / 2);
  const ph = 160;
  for (let i = 0; i < PANELS.length; i++) {
    const col = i % 2;
    const row = Math.floor(i / 2);
    drawPanel(cv, PANELS[i]!, gx + col * (pw + gap), gy + row * (ph + gap), pw, ph);
  }

  // Ticker
  const ty = 866;
  const th = 64;
  cv.fillRect(24, ty, W - 48, th, INK);
  const tick = cv.wrap("ALSO: APPLE'S 2026 APP STORE AWARDS \u2022 SPICEJET FLIES NO FLIGHTS \u2022 MERCOSUR SUMMIT OPENS", W - 48 - 32, 3);
  let tyy = ty + 10;
  for (const ln of tick) {
    cv.text(ln, 40, tyy, 3, WHITE);
    tyy += 21 + 2;
  }

  // Footer: sources
  cv.centerText('SOURCES: WMO - REUTERS - AP - THE HINDU BUSINESSLINE - CNN - UN NEWS', W / 2, 944, 2, GREY);
  cv.centerText('DRAWN FROM REPORTS OF 4 DECEMBER 2026', W / 2, 966, 2, GREY);

  return encodePNG(W, H, cv.data);
}

function main(): void {
  const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';
  mkdirSync(outDir, { recursive: true });
  const png = compose();
  writeFileSync(join(outDir, 'entry.png'), png);
  console.error(`wrote entry.png: ${png.length} bytes, ${W}x${H}`);
}

main();
