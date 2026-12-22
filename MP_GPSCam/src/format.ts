import type { Meta } from './types';

export type Units = { dms: boolean; feet: boolean };
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const two = (n: number) => String(n).padStart(2, '0');

export function dateTime(t: number): string {
  const d = new Date(t);
  const off = -d.getTimezoneOffset();
  const a = Math.abs(off);
  const zone = `GMT${off < 0 ? '−' : '+'}${Math.floor(a / 60)}${a % 60 ? ':' + two(a % 60) : ''}`;
  return `${dateOnly(t)}, ${two(d.getHours())}:${two(d.getMinutes())}:${two(d.getSeconds())} ${zone}`;
}
export function dateOnly(t: number): string {
  const d = new Date(t);
  return `${d.getDate()} ${MONTHS[d.getMonth()]} ${d.getFullYear()}`;
}
export function timeLine(m: Meta): string {
  return (m.late ? 'Stamped ' : '') + dateTime(m.time);
}

function dms(v: number, pos: string, neg: string): string {
  // Work in tenths of a second so that rounding can never print 60.0″.
  const tenths = Math.round(Math.abs(v) * 36000);
  const deg = Math.floor(tenths / 36000);
  const min = Math.floor((tenths % 36000) / 600);
  const sec = ((tenths % 600) / 10).toFixed(1).padStart(4, '0');
  return `${deg}°${two(min)}′${sec}″ ${v < 0 ? neg : pos}`;
}
export function coords(m: Pick<Meta, 'lat' | 'lon'>, u: Units): string {
  if (m.lat == null || m.lon == null) return 'Location not recorded';
  if (u.dms) return `${dms(m.lat, 'N', 'S')}  ${dms(m.lon, 'E', 'W')}`;
  return `${Math.abs(m.lat).toFixed(5)}° ${m.lat < 0 ? 'S' : 'N'}, ${Math.abs(m.lon).toFixed(5)}° ${m.lon < 0 ? 'W' : 'E'}`;
}
export function metres(v: number, u: Units): string {
  return u.feet ? `${Math.round(v * 3.28084)} ft` : `${Math.round(v)} m`;
}
export function quality(m: Meta, u: Units): string {
  if (m.lat == null) return '';
  return [
    m.alt != null ? `Altitude ${metres(m.alt, u)}` : '',
    m.acc != null ? `Accuracy ±${metres(Math.max(1, m.acc), u)}` : '',
    m.how,
  ].filter(Boolean).join(', ');
}
const POINTS = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
export function facing(h: number | null): string {
  if (h == null) return '';
  const d = ((Math.round(h) % 360) + 360) % 360;
  return `Facing ${POINTS[Math.round(d / 45) % 8]} (${d}°)`;
}

/** A copy of the details with everything that names the place removed. */
export function hideLocation(m: Meta): Meta {
  return { ...m, lat: null, lon: null, alt: null, acc: null, heading: null, how: '', place: '', hide: true };
}
export function mapUrl(m: Meta): string {
  return m.lat == null ? '' : `https://www.google.com/maps/search/?api=1&query=${m.lat.toFixed(6)},${m.lon!.toFixed(6)}`;
}
export function caption(m: Meta, u: Units): string {
  return [
    m.place,
    m.project && `Project: ${m.project}`,
    m.note,
    timeLine(m),
    !m.hide && m.lat != null ? `${coords(m, u)}\n${mapUrl(m)}` : '',
  ].filter(Boolean).join('\n');
}
export function fileName(m: Meta): string {
  const d = new Date(m.time);
  return `${m.hide ? 'Photo' : 'GPS'}_${d.getFullYear()}${two(d.getMonth() + 1)}${two(d.getDate())}_${two(d.getHours())}${two(d.getMinutes())}${two(d.getSeconds())}.jpg`;
}

/** Reads "12.9716, 77.5946". Returns null for anything that is not a real position. */
export function parseCoords(s: string): { lat: number; lon: number } | null {
  const q = s.match(/^\s*(-?\d+(?:\.\d+)?)\s*[,\s]\s*(-?\d+(?:\.\d+)?)\s*$/);
  if (!q) return null;
  const lat = Number(q[1]);
  const lon = Number(q[2]);
  return Math.abs(lat) <= 90 && Math.abs(lon) <= 180 ? { lat, lon } : null;
}

export function escapeHtml(s: string): string {
  return s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
}

export function csv(list: Meta[]): string {
  const cell = (v: unknown) => {
    let s = String(v ?? '');
    // Stop spreadsheets from running typed text as a formula. Real numbers, such as -37.8, stay numbers.
    if (typeof v === 'string' && /^\s*[=+\-@]|^[\t\r\n]/.test(s)) s = "'" + s;
    return `"${s.replace(/"/g, '""')}"`;
  };
  const rows: unknown[][] = [
    ['Time', 'Time is', 'Project', 'Place', 'Latitude', 'Longitude', 'Altitude m', 'Accuracy m', 'Heading', 'Location source', 'Note'],
    ...list.map((m) => [
      new Date(m.time).toISOString(), m.late ? 'when stamped' : 'when taken', m.project, m.place, m.lat, m.lon,
      m.alt, m.acc, m.heading, m.lat == null ? 'not recorded' : m.how || 'live GPS', m.note,
    ]),
  ];
  return '\ufeff' + rows.map((r) => r.map(cell).join(',')).join('\r\n');
}
