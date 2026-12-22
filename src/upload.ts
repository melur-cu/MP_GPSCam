import { Alert } from 'react-native';
import { normalise, pickPhotos, savePhoto } from './photos';
import type { Nav } from './nav';
import type { Pending } from './store';
import type { Meta, Photo, Settings } from './types';
import type { PhotoInfo } from './exif';
import { address } from './useGps';

export function extras(s: Settings) {
  return { project: s.projectsOn ? s.project : '', brand: s.logoOn, company: s.logoOn ? s.company : '' };
}
async function details(i: PhotoInfo, s: Settings): Promise<Meta> {
  const has = i.lat != null && i.lon != null;
  return {
    ...extras(s), lat: i.lat ?? null, lon: i.lon ?? null, alt: i.alt ?? null, acc: i.acc ?? null,
    heading: s.fields.heading ? i.heading ?? null : null,
    place: has ? await address(i.lat!, i.lon!) : '', how: has ? 'Location from photo file' : '',
    note: s.note, time: i.time ?? Date.now(), late: i.time == null,
  };
}

/** One photo opens the check screen. Several are stamped straight away, each with its own place and time. */
export async function upload(
  s: Settings,
  api: { setPending: (p: Pending) => void; addPhotos: (p: Photo[]) => Promise<void>; nav: Nav; progress: (t: string) => void; many: 'push' | 'stay' },
) {
  let picked;
  try { picked = await pickPhotos(); } catch { Alert.alert('Photos could not be opened', 'Allow photo access in your phone settings, then try again.'); return; }
  if (!picked.length) return;
  try {
    if (picked.length === 1) {
      api.progress('Opening photo…');
      const n = await normalise(picked[0].uri);
      api.setPending({ ...n, meta: await details(picked[0].info, s), uploaded: true });
      api.nav.push({ name: 'review' });
      return;
    }
    let done = 0, noPlace = 0, bad = 0;
    for (const p of picked) {
      api.progress(`Stamping ${done + bad + 1} of ${picked.length}`);
      try {
        const n = await normalise(p.uri);
        const meta = await details(p.info, s);
        await api.addPhotos([await savePhoto(n.uri, n.w, n.h, meta, s)]);
        done++;
        if (meta.lat == null) noPlace++;
      } catch { bad++; }
    }
    if (api.many === 'push') api.nav.push({ name: 'gallery' });
    Alert.alert(`${done} photo${done === 1 ? '' : 's'} stamped`, [noPlace && `${noPlace} had no location in the file.`, bad && `${bad} could not be opened.`].filter(Boolean).join('\n') || 'Each has its own place and time.');
  } catch {
    Alert.alert('That photo could not be opened', 'Try a different picture.');
  } finally {
    api.progress('');
  }
}
