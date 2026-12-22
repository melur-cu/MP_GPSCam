import { Skia, type SkImage } from '@shopify/react-native-skia';
import { Directory, File, Paths } from 'expo-file-system';
import { useEffect, useState } from 'react';
import { MAP_PX, mapKey, mapTiles, ZOOM } from './mapMath';
import type { Meta, Settings } from './types';

// Follows https://operations.osmfoundation.org/policies/tiles/ : a clear app identity, squares kept for
// 7 days or more, no bulk download, and the credit printed on every map. For heavy use, change SERVER to a paid provider.
const SERVER = 'https://tile.openstreetmap.org';
const AGENT = 'MP_GPSCam/1.1 (+https://github.com/melur-cu/MP_GPSCam)';
const KEEP_MS = 14 * 86_400_000;

const folder = () => {
  const d = new Directory(Paths.cache, 'map');
  if (!d.exists) d.create({ intermediates: true, idempotent: true });
  return d;
};
const age = (f: File) => Date.now() - (f.modificationTime ?? 0);

const fetching = new Map<string, Promise<File>>();
function tile(x: number, y: number): Promise<File> {
  const name = `${ZOOM}-${x}-${y}.png`;
  const f = new File(folder(), name);
  if (f.exists && f.size > 0 && age(f) < KEEP_MS) return Promise.resolve(f);
  let job = fetching.get(name);
  if (!job) {
    job = (async () => {
      const temp = new File(folder(), `${name}.part`);
      try {
        await File.downloadFileAsync(`${SERVER}/${ZOOM}/${x}/${y}.png`, temp, { headers: { 'User-Agent': AGENT }, idempotent: true });
        if (f.exists) f.delete();
        await temp.move(f);
        return new File(folder(), name);
      } catch (e) {
        if (f.exists && f.size > 0) return f; // An old map is better than none when offline.
        throw e;
      }
    })().finally(() => fetching.delete(name));
    fetching.set(name, job);
  }
  return job;
}

let last: { key: string; image: SkImage } | null = null;
export async function loadMap(lat: number, lon: number): Promise<SkImage> {
  const key = mapKey(lat, lon);
  if (last?.key === key) return last.image;
  const [la, lo] = key.split(',').map(Number);
  const parts = await Promise.all(mapTiles(la, lo).map(async (t) => {
    const image = Skia.Image.MakeImageFromEncoded(Skia.Data.fromBytes(await (await tile(t.x, t.y)).bytes()));
    if (!image) throw new Error('Map square could not be read');
    return { ...t, image };
  }));
  const surface = Skia.Surface.MakeOffscreen(MAP_PX, MAP_PX);
  if (!surface) throw new Error('No memory for the map');
  for (const p of parts) surface.getCanvas().drawImage(p.image, p.left, p.top);
  surface.flush();
  const shot = surface.makeImageSnapshot();
  const image = shot.makeNonTextureImage() ?? shot;
  last = { key, image };
  return image;
}

export const wantsMap = (m: Meta, s: Settings) => s.mapOn && s.style === 'card' && s.fields.tile && !m.hide && m.lat != null && m.lon != null;

/** For saving: waits a few seconds at most, then the stamp falls back to the coordinate grid. */
export async function mapFor(m: Meta, s: Settings): Promise<SkImage | null> {
  if (!wantsMap(m, s)) return null;
  return Promise.race([loadMap(m.lat!, m.lon!).catch(() => null), new Promise<null>((r) => setTimeout(() => r(null), 6000))]);
}

/** For previews: null until the map is ready. Tries again now and then while offline. */
export function useMap(m: Meta, s: Settings): SkImage | null {
  const key = wantsMap(m, s) ? mapKey(m.lat!, m.lon!) : '';
  const [got, setGot] = useState<{ key: string; image: SkImage } | null>(null);
  useEffect(() => {
    if (!key) return;
    let live = true;
    let retry: ReturnType<typeof setTimeout>;
    const [lat, lon] = key.split(',').map(Number);
    const go = () => loadMap(lat, lon)
      .then((image) => { if (live) setGot({ key, image }); })
      .catch(() => { if (live) retry = setTimeout(go, 15_000); });
    go();
    return () => { live = false; clearTimeout(retry); };
  }, [key]);
  return got && got.key === key ? got.image : null;
}

/** Map squares show where someone has been, so old ones are removed, and all of them when the map is switched off. */
export function clearMap(all: boolean) {
  try {
    for (const f of folder().list()) if (f instanceof File && (all || age(f) > KEEP_MS * 2)) f.delete();
  } catch { /* the system also clears this folder */ }
}
