import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import * as Print from 'expo-print';
import { File, Paths } from 'expo-file-system';
import { coords, dateOnly, escapeHtml as esc, facing, hideLocation, quality, timeLine } from './format';
import { photoUri } from './photos';
import type { Photo, Settings } from './types';

export async function makeReport(photos: Photo[], title: string, withLocation: boolean, s: Settings, progress: (n: number) => void): Promise<string> {
  const rows: string[] = [];
  for (const [i, p] of photos.entries()) {
    progress(i + 1);
    const ref = await ImageManipulator.manipulate(photoUri(p.raw)).resize(p.w >= p.h ? { width: 900 } : { height: 900 }).renderAsync();
    const { base64 } = await ref.saveAsync({ format: SaveFormat.JPEG, compress: 0.75, base64: true });
    const m = withLocation ? p.meta : hideLocation(p.meta);
    const lines = [
      m.project && `<b>Project: ${esc(m.project)}</b>`,
      m.place && `<b>${esc(m.place)}</b>`,
      !m.hide && esc(coords(m, s)),
      esc(quality(m, s)),
      esc(facing(m.heading)),
      esc(timeLine(m)),
      m.note && `<b>Note: ${esc(m.note)}</b>`,
    ].filter(Boolean);
    rows.push(`<section><div class="pic"><img src="data:image/jpeg;base64,${base64}"></div><div><h2>Photo ${i + 1}</h2>${lines.map((l) => `<p>${l}</p>`).join('')}</div></section>`);
  }
  const logo = s.logoOn && s.logo ? await new File(photoUri(s.logo)).base64().catch(() => '') : '';
  const sub = [s.logoOn && s.company, `${photos.length} photo${photos.length === 1 ? '' : 's'}`, `Made ${dateOnly(Date.now())}`].filter(Boolean) as string[];
  const html = `<!DOCTYPE html><html><head><meta charset="utf-8"><style>
@page{size:A4;margin:14mm}*{box-sizing:border-box}body{margin:0;font:11pt/1.45 -apple-system,Roboto,"Noto Sans",sans-serif;color:#15140f;-webkit-print-color-adjust:exact}
header{background:#ffd400;padding:6mm;display:flex;justify-content:space-between;align-items:center;gap:6mm;margin-bottom:4mm}h1{margin:0;font-size:21pt;line-height:1.15}header p{margin:1mm 0 0}header img{max-height:16mm;max-width:45mm;background:#fff;padding:1.5mm}
section{display:flex;gap:7mm;padding:4mm 0;border-bottom:1px solid #c9c5b0;page-break-inside:avoid;break-inside:avoid}.pic{width:78mm;flex:none}.pic img{max-width:78mm;max-height:66mm;display:block}h2{margin:0 0 1mm;font-size:13pt}p{margin:0 0 1mm;overflow-wrap:anywhere}
</style></head><body><header><div><h1>${esc(title)}</h1><p>${sub.map(esc).join(' &nbsp; ')}</p></div>${logo ? `<img src="data:image/png;base64,${logo}">` : ''}</header>${rows.join('')}</body></html>`;
  const { uri } = await Print.printToFileAsync({ html, width: 595, height: 842 });
  const safe = title.replace(/[^\p{L}\p{M}\p{N} _-]/gu, '').trim().slice(0, 60) || 'Photo report';
  const out = new File(Paths.cache, `${safe}.pdf`);
  if (out.exists) out.delete();
  await new File(uri).move(out);
  return out.uri;
}
