import * as Location from 'expo-location';
import { useEffect, useRef, useState } from 'react';

export interface Fix { lat: number; lon: number; alt: number | null; acc: number | null; at: number; mocked: boolean }
export type GpsState = 'asking' | 'refused' | 'off' | 'searching' | 'weak' | 'good';
export const WEAK_METRES = 20;
/** A position older than this is not used, so a photo is never stamped with somewhere you have left. */
const STALE_MS = 45_000;
const near = (a: Fix, b: { lat: number; lon: number }) =>
  Math.hypot((a.lat - b.lat) * 111_320, (a.lon - b.lon) * 111_320 * Math.cos((a.lat * Math.PI) / 180));

export function useGps(enabled: boolean, wantHeading: boolean) {
  const [perm, setPerm] = useState<'asking' | 'refused' | 'ok'>('asking');
  const [services, setServices] = useState(true);
  const [fix, setFix] = useState<Fix | null>(null);
  const [heading, setHeading] = useState<number | null>(null);
  const [place, setPlace] = useState('');
  const [, tick] = useState(0);
  const looked = useRef<{ lat: number; lon: number; at: number } | null>(null);
  const last = useRef(0);

  const ask = async () => {
    const r = await Location.requestForegroundPermissionsAsync();
    setPerm(r.granted ? 'ok' : 'refused');
    return r;
  };
  useEffect(() => { if (enabled) ask().catch(() => setPerm('refused')); }, [enabled]);

  useEffect(() => {
    if (!enabled || perm !== 'ok') return;
    let live = true;
    const subs: Location.LocationSubscription[] = [];
    const keep = (s: Location.LocationSubscription) => { if (live) subs.push(s); else s.remove(); };
    const take = (l: Location.LocationObject) => {
      if (!live) return;
      last.current = l.timestamp;
      setServices(true);
      setFix({ lat: l.coords.latitude, lon: l.coords.longitude, alt: l.coords.altitude, acc: l.coords.accuracy, at: l.timestamp, mocked: !!l.mocked });
    };
    Location.watchPositionAsync({ accuracy: Location.Accuracy.BestForNavigation, timeInterval: 2000, distanceInterval: 0 }, take)
      .then(keep).catch(() => live && setServices(false));
    // Some phones stop reporting while they are still, so ask again before the position goes stale.
    const t = setInterval(async () => {
      tick((n) => n + 1);
      try {
        const on = await Location.hasServicesEnabledAsync();
        if (live) setServices(on);
        if (on && Date.now() - last.current > 20_000) take(await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.High }));
      } catch { /* no signal; the state below already says so */ }
    }, 10_000);
    return () => { live = false; clearInterval(t); subs.forEach((s) => s.remove()); };
  }, [enabled, perm]);

  useEffect(() => {
    if (!enabled || perm !== 'ok' || !wantHeading) { setHeading(null); return; }
    let live = true;
    let sub: Location.LocationSubscription | undefined;
    Location.watchHeadingAsync((h) => { if (live) setHeading(h.trueHeading >= 0 ? Math.round(h.trueHeading) : null); })
      .then((s) => { if (live) sub = s; else s.remove(); }).catch(() => {});
    return () => { live = false; sub?.remove(); };
  }, [enabled, perm, wantHeading]);

  // The phone's own address lookup. Runs again only after moving 30 m, and quietly gives nothing offline.
  useEffect(() => {
    if (!fix) return;
    const was = looked.current;
    const moved = was ? near(fix, was) : Infinity;
    if (was && (moved < 30 ? place || Date.now() - was.at < 30_000 : Date.now() - was.at < 5_000)) return;
    if (moved > 150) setPlace('');
    looked.current = { lat: fix.lat, lon: fix.lon, at: Date.now() };
    let live = true;
    address(fix.lat, fix.lon).then((a) => { if (live && a) setPlace(a); });
    return () => { live = false; };
  }, [fix?.lat, fix?.lon, fix?.at]);

  const fresh = fix && Date.now() - fix.at < STALE_MS ? fix : null;
  const state: GpsState = perm !== 'ok' ? perm : !services ? 'off' : !fresh ? 'searching' : (fresh.acc ?? 999) > WEAK_METRES ? 'weak' : 'good';
  return { fix: fresh, heading, place: fresh ? place : '', state, ask };
}
export type Gps = ReturnType<typeof useGps>;

export async function address(latitude: number, longitude: number): Promise<string> {
  try {
    const [a] = await Location.reverseGeocodeAsync({ latitude, longitude });
    if (!a) return '';
    const street = [a.streetNumber, a.street].filter(Boolean).join(' ') || a.name;
    return [...new Set([street, a.district, a.city ?? a.subregion, a.region, a.postalCode, a.country].filter(Boolean))].join(', ');
  } catch {
    return '';
  }
}
