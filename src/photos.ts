import { ImageFormat, Skia, type SkImage } from '@shopify/react-native-skia';
import { Directory, File, Paths } from 'expo-file-system';
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import * as ImagePicker from 'expo-image-picker';
import { Asset, requestPermissionsAsync } from 'expo-media-library';
import { exifTime, readExif, validPosition, writeExif, type PhotoInfo } from './exif';
import { fileName } from './format';
import { mapFor } from './map';
import { drawStamp } from './stamp';
import type { Meta, Photo, Settings } from './types';

const MAX_SIDE = 3000;
const folder = () => {
  const d = new Directory(Paths.document, 'photos');
  if (!d.exists) d.create({ intermediates: true, idempotent: true });
  return d;
};
export const photoUri = (name: string) => new File(folder(), name).uri;

export async function loadImage(uri: string): Promise<SkImage | null> {
  const data = Skia.Data.fromBytes(await new File(uri).bytes());
  const image = Skia.Image.MakeImageFromEncoded(data);
  data.dispose();
  return image;
}

/** Any camera or library picture → an upright JPEG with no metadata, at most 3000 px on its long side. */
export async function normalise(uri: string): Promise<{ uri: string; w: number; h: number }> {
  let ref = await ImageManipulator.manipulate(uri).renderAsync();
  if (Math.max(ref.width, ref.height) > MAX_SIDE) {
    ref = await ImageManipulator.manipulate(ref)
      .resize(ref.width >= ref.height ? { width: MAX_SIDE } : { height: MAX_SIDE })
      .renderAsync();
  }
  const r = await ref.saveAsync({ format: SaveFormat.JPEG, compress: 0.92 });
  return { uri: r.uri, w: r.width, h: r.height };
}

/** Prints the stamp onto a picture and returns finished JPEG bytes. */
async function render(rawUri: string, meta: Meta, s: Settings): Promise<Uint8Array> {
  const image = await loadImage(rawUri);
  if (!image) throw new Error('The picture could not be opened.');
  const logo = s.logo && meta.brand ? await loadImage(photoUri(s.logo)).catch(() => null) : null;
  const map = await mapFor(meta, s);
  const w = image.width();
  const h = image.height();
  const surface = Skia.Surface.MakeOffscreen(w, h);
  if (!surface) throw new Error('Not enough memory to stamp this picture.');
  const canvas = surface.getCanvas();
  canvas.drawImage(image, 0, 0);
  drawStamp(Skia, canvas, w, h, meta, s, { logo, map });
  surface.flush();
  const out = surface.makeImageSnapshot();
  const jpeg = out.encodeToBytes(ImageFormat.JPEG, 92);
  [out, surface, image, logo].forEach((x) => x?.dispose());
  if (!jpeg.length) throw new Error('The picture could not be saved.');
  return writeExif(jpeg, meta, s.gpsInFile);
}

export async function savePhoto(rawUri: string, w: number, h: number, meta: Meta, s: Settings): Promise<Photo> {
  const id = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  const file = new File(folder(), `${id}.jpg`);
  const raw = new File(folder(), `${id}_clean.jpg`);
  await file.write(await render(rawUri, meta, s));
  await new File(rawUri).copy(raw);
  return { id, file: file.name, raw: raw.name, w, h, meta };
}

export function deletePhotoFiles(p: Photo) {
  for (const n of [p.file, p.raw]) {
    const f = new File(folder(), n);
    if (f.exists) f.delete();
  }
}

/** A copy with a readable name, ready for the share menu. Pass hidden details for a copy without location. */
export async function shareCopy(p: Photo, meta: Meta, s: Settings): Promise<string> {
  const out = new File(Paths.cache, fileName(meta));
  if (out.exists) out.delete();
  if (meta.hide) await out.write(await render(photoUri(p.raw), meta, s));
  else await new File(photoUri(p.file)).copy(out);
  return out.uri;
}

/** Copies a stamped photo to the phone's own gallery. Returns false when the person refused access. */
export async function toPhoneGallery(p: Photo): Promise<boolean> {
  const { granted } = await requestPermissionsAsync(true);
  if (!granted) return false;
  await Asset.create(photoUri(p.file));
  return true;
}

/**
 * Removes working copies left by earlier sessions: camera originals, picked photos, shared copies and reports.
 * They can hold a location, so they should not outlive the photo they came from.
 */
export function clearWorkingCopies() {
  try {
    for (const item of new Directory(Paths.cache).list()) {
      const ours = item instanceof Directory
        ? ['Camera', 'ImageManipulator', 'ImagePicker', 'Print'].includes(item.name)
        : /^(GPS|Photo)_\d{8}_\d{6}\.jpg$|\.pdf$|^MP_GPSCam photos\.csv$/.test(item.name);
      if (ours) item.delete();
    }
  } catch { /* the system also clears this folder when it needs space */ }
}

export interface Picked { uri: string; info: PhotoInfo }
export async function pickPhotos(): Promise<Picked[]> {
  const r = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], allowsMultipleSelection: true, exif: true, quality: 1 });
  if (r.canceled) return [];
  return Promise.all(r.assets.map(async (a) => {
    let info: PhotoInfo = {};
    try { info = readExif(await new File(a.uri).bytes()); } catch { /* fall through to what the picker reported */ }
    return { uri: a.uri, info: { ...fromPicker(a.exif), ...info } };
  }));
}
function fromPicker(x: Record<string, unknown> | null | undefined): PhotoInfo {
  if (!x) return {};
  const out: PhotoInfo = { time: exifTime(x.DateTimeOriginal) };
  if (out.time === undefined) delete out.time;
  const signed = (v: unknown, ref: unknown, neg: string) =>
    typeof v !== 'number' ? v : typeof ref === 'string' && ref ? Math.abs(v) * (ref[0] === neg ? -1 : 1) : v;
  const lat = signed(x.GPSLatitude, x.GPSLatitudeRef, 'S');
  const lon = signed(x.GPSLongitude, x.GPSLongitudeRef, 'W');
  if (validPosition(lat, lon)) {
    out.lat = lat as number;
    out.lon = lon as number;
    if (typeof x.GPSAltitude === 'number') out.alt = x.GPSAltitude;
  }
  return out;
}

export async function pickLogo(): Promise<string | null> {
  const r = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 1 });
  if (r.canceled) return null;
  const a = r.assets[0];
  const ref = await ImageManipulator.manipulate(a.uri).resize(a.width >= a.height ? { width: 480 } : { height: 480 }).renderAsync();
  const saved = await ref.saveAsync({ format: SaveFormat.PNG });
  const f = new File(folder(), `logo-${Date.now()}.png`);
  await new File(saved.uri).copy(f);
  return f.name;
}
export function deleteLogo(name: string) {
  const f = new File(folder(), name);
  if (name && f.exists) f.delete();
}
