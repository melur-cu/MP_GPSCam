import type { SkCanvas, SkImage, Skia as SkiaValue, SkParagraph, SkTypefaceFontProvider } from '@shopify/react-native-skia';
import { coords, facing, quality, timeLine } from './format.ts';
import type { Meta, Settings } from './types';

type SkiaApi = typeof SkiaValue;
type Look = Pick<Settings, 'style' | 'fields' | 'dms' | 'feet' | 'posX' | 'posY' | 'size'>;
export interface Box { x: number; y: number; w: number; h: number; /** Free space the stamp can move in. */ roomX: number; roomY: number }
const SIZES = { small: 0.78, medium: 1, large: 1.25 };
interface Options { logo?: SkImage | null; /** Street map; without one the tile shows a coordinate grid. */ map?: SkImage | null; fonts?: SkTypefaceFontProvider; family?: string }

/** The lines a stamp prints, in order: [text, size, bold]. */
export function stampLines(m: Meta, s: Pick<Look, 'fields' | 'dms' | 'feet'>): [string, number, boolean][] {
  const f = s.fields;
  const out: [string, number, boolean][] = [];
  const add = (on: boolean, text: string, size: number, bold: boolean) => { if (on && text) out.push([text, size, bold]); };
  add(f.place, m.place, 27, true);
  add(true, m.project ? `Project: ${m.project}` : '', 21, true);
  add(!m.hide && (f.coords || m.lat == null), coords(m, s), 22, true);
  add(f.alt, quality(m, s), 21, false);
  add(f.heading && m.lat != null, facing(m.heading), 21, false);
  add(f.time, timeLine(m), 21, false);
  add(f.note, m.note, 21, true);
  return out;
}

/**
 * Draws the stamp onto any canvas. The live preview and the saved file both use this,
 * so what is seen in the viewfinder is what is saved.
 * Returns where the stamp landed, so that it can be dragged.
 * Text goes through Skia paragraphs, which shape and fall back to system fonts for every script.
 */
export function drawStamp(Skia: SkiaApi, c: SkCanvas, W: number, H: number, m: Meta, s: Look, o: Options = {}): Box | null {
  const u = (Math.min(W, H * 0.9) / 720) * SIZES[s.size];
  const wide = W > H;
  const card = s.style === 'card';
  const strip = s.style === 'strip';
  const pad = 20 * u;
  const gap = 5 * u;
  const edge = Math.min(W, H) / 45;
  const margin = card ? edge : 0;
  const tile = card && s.fields.tile && !m.hide ? 176 * u : 0;
  const logo = m.brand ? o.logo ?? null : null;
  const headH = logo || (m.brand && m.company) ? 46 * u : 0;
  const inset = pad + (tile ? tile + 18 * u : 0);
  const two = strip && wide;
  const colW = two ? (W - 3 * pad) / 2 : (wide && !strip ? 0.68 : 1) * (W - 2 * margin) - inset - pad;
  const ink = Skia.Color(strip ? '#15140f' : '#ffffff');

  const para = (text: string, size: number, bold: boolean, width: number, lines = 3, color = ''): SkParagraph => {
    const style = {
      color: color ? Skia.Color(color) : ink,
      fontSize: size * u,
      fontStyle: { weight: bold ? 700 : 400 },
      ...(o.family ? { fontFamilies: [o.family] } : {}),
      ...(s.style === 'plain' ? { shadows: [{ color: Skia.Color('rgba(0,0,0,0.85)'), offset: { x: 0, y: 2 * u }, blurRadius: 5 * u }] } : {}),
    };
    const b = Skia.ParagraphBuilder.Make({ maxLines: lines, ellipsis: '…', textStyle: style }, o.fonts);
    const p = b.pushStyle(style).addText(text).build();
    p.layout(width);
    return p;
  };

  const rows = stampLines(m, s).map(([t, size, bold]) => para(t, size, bold, colW));
  if (!rows.length && !tile && !headH) return null;
  const height = (a: SkParagraph[]) => a.reduce((n, p) => n + p.getHeight() + gap, 0);
  const lead = headH ? 1.5 : 0;
  const cut = two ? Math.max(0, Math.min(rows.length, Math.ceil((rows.length + lead) / 2 - lead))) : rows.length;
  const textH = Math.max(headH + height(rows.slice(0, cut)), height(rows.slice(cut)));
  const boxH = Math.max(textH, tile) + 2 * pad;
  const company = m.brand && m.company ? para(m.company, 23, true, colW * (logo ? 0.5 : 1), 1) : null;
  const logoK = logo ? Math.min((34 * u) / logo.height(), (colW * 0.45) / logo.width()) : 0;
  const logoW = logo ? logo.width() * logoK + 18 * u : 0;
  // The box is only as wide as its text, which leaves room to move it sideways.
  const textW = Math.max(headH ? logoW + (company?.getLongestLine() ?? 0) : 0, ...rows.map((p) => p.getLongestLine()));
  const boxW = strip ? W : Math.min(W - 2 * margin, textW ? inset + textW + pad + 2 * u : tile + 2 * pad);
  const roomX = Math.max(0, W - 2 * margin - boxW);
  const roomY = Math.max(0, H - 2 * margin - boxH);
  const left = margin + roomX * s.posX;
  const top = margin + roomY * s.posY;
  const x = left + inset;

  const fill = (color: string) => { const p = Skia.Paint(); p.setAntiAlias(true); p.setColor(Skia.Color(color)); return p; };
  if (card) c.drawRRect(Skia.RRectXY(Skia.XYWHRect(left, top, boxW, boxH), 14 * u, 14 * u), fill('rgba(21,20,15,0.85)'));
  if (strip) c.drawRect(Skia.XYWHRect(0, top, W, boxH), fill('#ffd400'));
  if (tile) {
    const tx = left + pad;
    const ty = top + (boxH - tile) / 2;
    drawTile(Skia, c, tx, ty, tile, m, fill, m.lat != null ? o.map ?? null : null);
    if (o.map && m.lat != null) {
      // The map's licence asks for this credit to stay visible wherever the map is shown.
      const credit = para('© OpenStreetMap', 13, false, tile, 1, '#15140f');
      const h = credit.getHeight() + 2 * u;
      const w = credit.getLongestLine() + 8 * u;
      c.drawRect(Skia.XYWHRect(tx + tile - w, ty + tile - h, w, h), fill('rgba(255,255,255,0.85)'));
      credit.paint(c, tx + tile - w + 4 * u, ty + tile - h + u);
    }
  }

  const start = top + (boxH - textH) / 2;
  let y = start;
  if (headH) {
    if (logo) {
      const h = 34 * u;
      const w = logo.width() * logoK;
      const hh = logo.height() * logoK;
      c.drawRRect(Skia.RRectXY(Skia.XYWHRect(x, y, w + 8 * u, h + 4 * u), 4 * u, 4 * u), fill('#ffffff'));
      c.drawImageRect(logo, Skia.XYWHRect(0, 0, logo.width(), logo.height()), Skia.XYWHRect(x + 4 * u, y + 2 * u + (h - hh) / 2, w, hh), fill('#ffffff'));
    }
    company?.paint(c, x + logoW, y + (38 * u - company.getHeight()) / 2);
    y += headH;
  }
  rows.forEach((p, i) => {
    if (two && i === cut) y = start;
    p.paint(c, two && i >= cut ? x + colW + pad : x, y);
    y += p.getHeight() + gap;
  });
  return { x: left, y: top, w: boxW, h: boxH, roomX, roomY };
}

/** The street map, or a 0.01° coordinate grid with the photo's position at the pin. The grid needs no signal. */
function drawTile(Skia: SkiaApi, c: SkCanvas, x: number, y: number, s: number, m: Meta, fill: (color: string) => ReturnType<SkiaApi['Paint']>, map: SkImage | null) {
  c.save();
  c.clipRect(Skia.XYWHRect(x, y, s, s), 1 /* intersect */, true);
  c.drawRect(Skia.XYWHRect(x, y, s, s), fill('#f4f1e2'));
  const cx = x + s / 2;
  const cy = y + s * (map ? 0.5 : 0.62);
  if (map) c.drawImageRectOptions(map, Skia.XYWHRect(0, 0, map.width(), map.height()), Skia.XYWHRect(x, y, s, s), 1 /* linear */, 2 /* linear mipmap */, fill('#ffffff'));
  else if (m.lat != null && m.lon != null) {
    const frac = (v: number) => (((v * 100) % 1) + 1) % 1;
    const step = s / 3.2;
    const line = fill('#0b45d9');
    const t = s * 0.009;
    for (let k = -3; k < 4; k++) {
      c.drawRect(Skia.XYWHRect(cx + (k - frac(m.lon)) * step, y, t, s), line);
      c.drawRect(Skia.XYWHRect(x, cy + (k + frac(m.lat)) * step, s, t), line);
    }
  }
  // Pin drawn on the same 1024 grid as the app logo; its tip is at 512,548.
  c.save();
  c.translate(cx, cy);
  c.scale(s / 1024, s / 1024);
  c.translate(-512, -548);
  const pin = Skia.Path.MakeFromSVGString('M512 548C470 486 366 392 366 290a146 146 0 0 1 292 0C658 392 554 486 512 548Z');
  if (pin) c.drawPath(pin, fill(m.lat == null ? '#8a8778' : '#e23b24'));
  c.drawCircle(512, 290, 62, fill('#ffffff'));
  c.restore();
  // North mark: a small arrow, so that it needs no font.
  const north = Skia.Path.MakeFromSVGString('M0 -10L7 9L0 5L-7 9Z');
  if (north) {
    c.save();
    c.translate(x + s * 0.88, y + s * 0.13);
    c.scale(s / 150, s / 150);
    c.drawPath(north, fill('#15140f'));
    c.restore();
  }
  c.restore();
}
