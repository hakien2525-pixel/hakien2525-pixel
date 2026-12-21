import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import subsetFont from 'subset-font';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const FONT_REGULAR = path.join(ROOT, 'node_modules', '@fontsource', 'jetbrains-mono', 'files', 'jetbrains-mono-latin-400-normal.woff2');
const FONT_BOLD = path.join(ROOT, 'node_modules', '@fontsource', 'jetbrains-mono', 'files', 'jetbrains-mono-latin-700-normal.woff2');

let cachedFonts = null;

async function loadBaseFonts() {
  if (!cachedFonts) {
    const [regular, bold] = await Promise.all([
      fs.readFile(FONT_REGULAR),
      fs.readFile(FONT_BOLD),
    ]);
    cachedFonts = { regular, bold };
  }
  return cachedFonts;
}

export function esc(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

export function shortHash(input) {
  return crypto.createHash('sha256').update(String(input)).digest('hex').slice(0, 7);
}

export function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function wrapText(text, maxChars) {
  const words = String(text).trim().split(/\s+/);
  const lines = [];
  let current = '';
  for (const w of words) {
    if (!current) {
      current = w;
    } else if (current.length + 1 + w.length <= maxChars) {
      current += ' ' + w;
    } else {
      lines.push(current);
      current = w;
    }
  }
  if (current) lines.push(current);
  return lines;
}

/**
 * Generate subsetted JetBrains Mono @font-face CSS (regular + bold) containing only characters used in a card.
 */
export async function buildFontCss(textContent) {
  const { regular, bold } = await loadBaseFonts();
  const uniqueChars = [...new Set((textContent + ' 0123456789.-:/()[]->').split(''))].join('');
  const [subReg, subBold] = await Promise.all([
    subsetFont(regular, uniqueChars, { targetFormat: 'woff2' }),
    subsetFont(bold, uniqueChars, { targetFormat: 'woff2' }),
  ]);

  return `@font-face {
  font-family: 'JetBrains Mono';
  font-style: normal;
  font-weight: 400;
  src: url('data:font/woff2;base64,${subReg.toString('base64')}') format('woff2');
}
@font-face {
  font-family: 'JetBrains Mono';
  font-style: normal;
  font-weight: 700;
  src: url('data:font/woff2;base64,${subBold.toString('base64')}') format('woff2');
}`;
}

/**
 * Build stepped pop-in keyframes for `count` waves inside a 12s loop.
 * Base state stays visible so prefers-reduced-motion shows the finished card immediately.
 */
export function buildWaveKeyframes(prefix, count, { startPct = 2, spanPct = 18, holdEndPct = 85, fadeOutSpan = 5, fromTransform = 'scale(0.65)', fromOpacity = 0 } = {}) {
  const lines = [];
  for (let i = 0; i < count; i++) {
    const t0 = startPct + (i / Math.max(1, count - 1)) * spanPct;
    const t1 = t0 + 3.5;
    const t2 = holdEndPct + (i / Math.max(1, count - 1)) * 4;
    const t3 = Math.min(97.5, t2 + fadeOutSpan);
    lines.push(
      `@keyframes ${prefix}${i} { 0%, ${t0.toFixed(1)}% { opacity: ${fromOpacity}; transform: ${fromTransform}; } ${t1.toFixed(1)}%, ${t2.toFixed(1)}% { opacity: 1; transform: scale(1) translate(0, 0); } ${t3.toFixed(1)}%, 100% { opacity: ${fromOpacity}; transform: ${fromTransform}; } }`,
      `.${prefix}${i} { transform-box: fill-box; transform-origin: center; animation: ${prefix}${i} 12s cubic-bezier(0.22, 1, 0.36, 1) infinite; }`
    );
  }
  return lines.join('\n');
}

export function wrapSvg({ width, height, title, fontCss, extraCss, body, palette }) {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" width="${width}" height="${height}" role="img" aria-label="${esc(title)}">
  <title>${esc(title)}</title>
  <style>
${fontCss}
    * { box-sizing: border-box; }
    text { font-family: 'JetBrains Mono', monospace; }
${extraCss}
    @media (prefers-reduced-motion: reduce) {
      *, *::before, *::after {
        animation: none !important;
        transition: none !important;
      }
    }
  </style>
  <rect x="0.75" y="0.75" width="${width - 1.5}" height="${height - 1.5}" rx="16" fill="${palette.card}" stroke="${palette.border}" stroke-width="1.5" />
${body}
</svg>
`;
}
