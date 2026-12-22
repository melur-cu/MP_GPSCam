import type { Meta } from './types';

/** Location and time found in a JPEG. Missing values are simply absent. */
export interface PhotoInfo { lat?: number; lon?: number; alt?: number; acc?: number; heading?: number; time?: number }

export function readExif(bytes: Uint8Array): PhotoInfo {
  try {
    return parse(bytes);
  } catch {
    return {}; // A damaged header must never stop someone using their photo.
  }
}

function parse(bytes: Uint8Array): PhotoInfo {
  const v = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  if (v.byteLength < 4 || v.getUint16(0) !== 0xffd8) return {};
  let o = 2;
  while (o + 10 < v.byteLength) {
    const mark = v.getUint16(o);
    const len = v.getUint16(o + 2);
    if (mark === 0xffe1 && v.getUint32(o + 4) === 0x45786966) return tiff(v, o + 10);
    if (mark === 0xffda || mark >> 8 !== 0xff) break;
    o += 2 + len;
  }
  return {};
}

function tiff(v: DataView, t: number): PhotoInfo {
  const le = v.getUint16(t) === 0x4949;
  const u16 = (p: number) => v.getUint16(t + p, le);
  const u32 = (p: number) => v.getUint32(t + p, le);
  const ch = (p: number) => String.fromCharCode(v.getUint8(t + p));
  const ratio = (p: number) => u32(p) / (u32(p + 4) || 1);
  const dir = (p: number) => {
    const r: Record<number, number> = {};
    for (let i = 0, n = u16(p); i < n; i++) r[u16(p + 2 + i * 12)] = p + 2 + i * 12;
    return r;
  };
  const out: PhotoInfo = {};
  const root = dir(u32(4));
  if (root[0x8825]) {
    const g = dir(u32(root[0x8825] + 8));
    const angle = (e: number) => { const p = u32(e + 8); return ratio(p) + ratio(p + 8) / 60 + ratio(p + 16) / 3600; };
    if (g[2] && g[4]) {
      const lat = angle(g[2]) * (g[1] && ch(g[1] + 8) === 'S' ? -1 : 1);
      const lon = angle(g[4]) * (g[3] && ch(g[3] + 8) === 'W' ? -1 : 1);
      if (validPosition(lat, lon)) {
        out.lat = lat;
        out.lon = lon;
        if (g[6]) out.alt = ratio(u32(g[6] + 8)) * (g[5] && v.getUint8(t + g[5] + 8) === 1 ? -1 : 1);
        if (g[17]) out.heading = ratio(u32(g[17] + 8));
        if (g[31]) out.acc = ratio(u32(g[31] + 8));
      }
    }
  }
  if (root[0x8769]) {
    const x = dir(u32(root[0x8769] + 8));
    if (x[0x9003]) {
      let s = '';
      const p = u32(x[0x9003] + 8);
      for (let i = 0; i < 19; i++) s += ch(p + i);
      out.time = exifTime(s);
    }
  }
  return out;
}

/** 0,0 is what a stripped or empty GPS block reads as, so it counts as "no location". */
export function validPosition(lat: unknown, lon: unknown): boolean {
  return typeof lat === 'number' && typeof lon === 'number' && Number.isFinite(lat) && Number.isFinite(lon)
    && Math.abs(lat) <= 90 && Math.abs(lon) <= 180 && !(lat === 0 && lon === 0);
}
export function exifTime(s: unknown): number | undefined {
  const q = typeof s === 'string' ? s.match(/\d+/g)?.map(Number) : undefined;
  if (!q || q.length < 6 || !q[0]) return undefined;
  const t = new Date(q[0], q[1] - 1, q[2], q[3], q[4], q[5]).getTime();
  return Number.isFinite(t) ? t : undefined;
}

type Entry = [tag: number, type: number, count: number, data: number[]];

/** Returns the JPEG with a fresh EXIF block. Leaves location out when `withGps` is false. */
export function writeExif(jpeg: Uint8Array, m: Meta, withGps: boolean): Uint8Array {
  const ascii = (s: string) => [...s].map((c) => c.charCodeAt(0) & 127).concat(0);
  const num = (n: number, size: number) => Array.from({ length: size }, (_, i) => Math.floor(n / 2 ** (8 * (size - 1 - i))) & 255);
  const ratios = (...a: number[]) => a.flatMap((x) => [...num(Math.round(x * 1e4), 4), ...num(1e4, 4)]);
  const angle = (x: number) => {
    const a = Math.abs(x);
    const d = Math.floor(a);
    const q = (a - d) * 60;
    return ratios(d, Math.floor(q), (q - Math.floor(q)) * 60);
  };
  const dir = (at: number, entries: Entry[]) => {
    let next = at + 2 + entries.length * 12 + 4;
    const head = num(entries.length, 2);
    const data: number[] = [];
    for (const [tag, type, count, b] of entries) {
      head.push(...num(tag, 2), ...num(type, 2), ...num(count, 4));
      if (b.length > 4) {
        const even = b.length % 2 ? [...b, 0] : b;
        head.push(...num(next, 4));
        data.push(...even);
        next += even.length;
      } else head.push(...b, ...Array(4 - b.length).fill(0));
    }
    return [...head, 0, 0, 0, 0, ...data];
  };
  const d = new Date(m.time);
  const p = (n: number) => String(n).padStart(2, '0');
  const stamp = `${d.getFullYear()}:${p(d.getMonth() + 1)}:${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}:${p(d.getSeconds())}`;
  const exif: Entry[] = m.late ? [] : [[0x9003, 2, 20, ascii(stamp)]];
  let gps: Entry[] | null = null;
  if (withGps && !m.hide && m.lat != null && m.lon != null) {
    gps = [
      [0, 1, 4, [2, 3, 0, 0]],
      [1, 2, 2, ascii(m.lat < 0 ? 'S' : 'N')], [2, 5, 3, angle(m.lat)],
      [3, 2, 2, ascii(m.lon < 0 ? 'W' : 'E')], [4, 5, 3, angle(m.lon)],
    ];
    if (m.alt != null) gps.push([5, 1, 1, [m.alt < 0 ? 1 : 0]], [6, 5, 1, ratios(Math.abs(m.alt))]);
    if (m.heading != null) gps.push([16, 2, 2, ascii('T')], [17, 5, 1, ratios(m.heading)]);
    if (m.acc != null) gps.push([31, 5, 1, ratios(m.acc)]);
  }
  const root = (a: number, b: number) => dir(8, [
    [0x0131, 2, 10, ascii('MP_GPSCam')],
    [0x8769, 4, 1, num(a, 4)],
    ...(gps ? [[0x8825, 4, 1, num(b, 4)] as Entry] : []),
  ]);
  const a = 8 + root(0, 0).length;
  const e = dir(a, exif);
  const b = a + e.length;
  const body = [0x4d, 0x4d, 0, 42, 0, 0, 0, 8, ...root(a, b), ...e, ...(gps ? dir(b, gps) : [])];
  const app1 = [0xff, 0xe1, ...num(body.length + 8, 2), 0x45, 0x78, 0x69, 0x66, 0, 0, ...body];
  const out = new Uint8Array(jpeg.length + app1.length);
  out.set(jpeg.subarray(0, 2), 0);
  out.set(app1, 2);
  out.set(jpeg.subarray(2), 2 + app1.length);
  return out;
}
