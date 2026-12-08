/**
 * Generates brand SVGs (outlined type — no webfont required) and PNG exports.
 * Run: pnpm run generate:brand
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import * as fontkit from 'fontkit';
import { Resvg } from '@resvg/resvg-js';
import { brandPaths } from '../src/data/brandMark.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const fontPath = join(root, 'public/fonts/space-grotesk-variable.woff2');
const font = fontkit.openSync(fontPath);

// Standalone SVGs need literal colours from the site's dark palette.
const tokens = readFileSync(join(root, 'src/styles/settings/tokens.css'), 'utf8');

function colour(name) {
    const value = tokens.match(new RegExp(`--c-${name}:\\s*(hsl\\([^)]+\\))`))?.[1];
    if (!value) {
        throw new Error(`Missing HSL colour token --c-${name}`);
    }
    return value;
}

const colors = {
    bgStart: colour('slate-900'),
    bgEnd: colour('slate-950'),
    heading: colour('mist-bright'),
    muted: colour('mist-muted'),
    faviconBg: colour('ink-900')
};

function brandMark(x, y, size) {
    return `<g transform="translate(${x} ${y}) scale(${size / 20})">
        ${pathMarkup(brandPaths.outer, colour('violet-300'))}
        ${pathMarkup(brandPaths.middle, colour('violet-muted'))}
        ${pathMarkup(brandPaths.inner, colour('berry-bright-dark'))}
    </g>`;
}

/** Max wght axis on the variable font file */
const WGHT_BOLD = 700;
const WGHT_MEDIUM = 600;
const WGHT_REGULAR = 500;

/**
 * fontkit does not vary glyph outlines via { wght } on this file — stroke thickens paths.
 * @param {string} d
 * @param {string} fill
 * @param {number} strokeWidth
 */
function pathMarkup(d, fill, strokeWidth = 0) {
    if (!strokeWidth) {
        return `<path fill="${fill}" d="${d}"/>`;
    }

    return `<path fill="${fill}" stroke="${fill}" stroke-width="${strokeWidth}" stroke-linejoin="round" paint-order="stroke fill" d="${d}"/>`;
}

/**
 * @param {string} text
 * @param {number} x
 * @param {number} baseline
 * @param {number} fontSize
 * @param {number} [wght]
 */
function textToPath(text, x, baseline, fontSize, wght = WGHT_BOLD) {
    const run = font.layout(text, { wght });
    const scale = fontSize / font.unitsPerEm;
    let pen = x;
    const parts = [];
    let minY = Infinity;
    let maxY = -Infinity;

    for (let i = 0; i < run.glyphs.length; i++) {
        const glyph = run.glyphs[i];
        const path = glyph.path.transform(scale, 0, 0, -scale, pen, baseline);
        parts.push(path.toSVG());
        const box = path.bbox;
        minY = Math.min(minY, box.minY);
        maxY = Math.max(maxY, box.maxY);
        pen += run.positions[i].xAdvance * scale;
    }

    return {
        d: parts.join(''),
        centreY: (minY + maxY) / 2
    };
}

function buildOgSvg() {
    const markSize = 64;
    const wordmark = textToPath('LSCSS', 80 + markSize + 16, 280, 72, WGHT_BOLD);
    const markY = Math.round(wordmark.centreY - markSize / 2);
    const subtitle = textToPath('Layered Semantic CSS', 80, 360, 32, WGHT_MEDIUM);
    const tagline = textToPath('Calm CSS architecture for real teams', 80, 420, 22, WGHT_REGULAR);

    return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630" role="img" aria-labelledby="ogTitle">
    <title id="ogTitle">LSCSS — Layered Semantic CSS</title>
    <defs>
        <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stop-color="${colors.bgStart}"/>
            <stop offset="100%" stop-color="${colors.bgEnd}"/>
        </linearGradient>
    </defs>
    <rect width="1200" height="630" fill="url(#bg)"/>
    ${brandMark(80, markY, markSize)}
    ${pathMarkup(wordmark.d, colors.heading, 4)}
    ${pathMarkup(subtitle.d, colors.muted, 1.4)}
    ${pathMarkup(tagline.d, colors.muted, 1)}
</svg>
`;
}

function buildFaviconSvg() {
    return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32" role="img" aria-label="LSCSS">
    <rect width="32" height="32" rx="7" fill="${colors.faviconBg}"/>
    ${brandMark(4, 4, 24)}
</svg>
`;
}

function renderPng(svg, outPath, width) {
    const opts = {
        fitTo: width ? { mode: 'width', value: width } : undefined
    };

    if (!width) {
        delete opts.fitTo;
    }

    const resvg = new Resvg(svg, opts);
    writeFileSync(outPath, resvg.render().asPng());
}

const ogSvg = buildOgSvg();
const faviconSvg = buildFaviconSvg();

writeFileSync(join(root, 'public/images/og-default.svg'), ogSvg);
writeFileSync(join(root, 'public/favicon.svg'), faviconSvg);
renderPng(ogSvg, join(root, 'public/images/og-default.png'));
renderPng(faviconSvg, join(root, 'public/apple-touch-icon.png'), 180);

console.log('Wrote public/images/og-default.svg');
console.log('Wrote public/images/og-default.png');
console.log('Wrote public/favicon.svg');
console.log('Wrote public/apple-touch-icon.png (180×180)');
