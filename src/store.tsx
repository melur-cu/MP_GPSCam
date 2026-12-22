import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { clearMap } from './map';
import { clearWorkingCopies, deletePhotoFiles } from './photos';
import { defaults, type Meta, type Photo, type Settings } from './types';

/** A photo that has been taken or chosen but not yet saved. */
export interface Pending { uri: string; w: number; h: number; meta: Meta; uploaded: boolean }
/** A location typed by hand, used until live GPS is chosen again. */
export interface Manual { lat: number; lon: number; alt: number | null; place: string }

interface Store {
  ready: boolean;
  settings: Settings;
  set: (patch: Partial<Settings>) => void;
  photos: Photo[];
  addPhotos: (p: Photo[]) => Promise<void>;
  removePhoto: (id: string) => Promise<void>;
  pending: Pending | null;
  setPending: (p: Pending | null) => void;
  manual: Manual | null;
  setManual: (m: Manual | null) => void;
}
const Ctx = createContext<Store | null>(null);
export const useStore = (): Store => {
  const s = useContext(Ctx);
  if (!s) throw new Error('useStore needs StoreProvider');
  return s;
};

const SETTINGS = 'settings.v1';
const PHOTOS = 'photos.v1';
const read = async <T,>(key: string, fallback: T): Promise<T> => {
  try {
    const s = await AsyncStorage.getItem(key);
    return s ? (JSON.parse(s) as T) : fallback;
  } catch {
    return fallback;
  }
};

export function StoreProvider({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState(false);
  const [settings, setSettings] = useState<Settings>(defaults);
  const [photos, setPhotos] = useState<Photo[]>([]);
  const [pending, setPending] = useState<Pending | null>(null);
  const [manual, setManual] = useState<Manual | null>(null);
  const list = useRef<Photo[]>([]);
  const current = useRef<Settings>(defaults);

  useEffect(() => {
    clearWorkingCopies();
    clearMap(false);
    (async () => {
      const s = await read<Partial<Settings>>(SETTINGS, {});
      current.current = { ...defaults, ...s, fields: { ...defaults.fields, ...s.fields } };
      list.current = await read<Photo[]>(PHOTOS, []);
      setSettings(current.current);
      setPhotos(list.current);
      setReady(true);
    })();
  }, []);

  const set = useCallback((patch: Partial<Settings>) => {
    current.current = { ...current.current, ...patch };
    setSettings(current.current);
    AsyncStorage.setItem(SETTINGS, JSON.stringify(current.current)).catch(() => {});
  }, []);
  const commit = useCallback(async (next: Photo[]) => {
    await AsyncStorage.setItem(PHOTOS, JSON.stringify(next));
    list.current = next;
    setPhotos(next);
  }, []);
  const addPhotos = useCallback((p: Photo[]) => commit([...p, ...list.current]), [commit]);
  const removePhoto = useCallback(async (id: string) => {
    const p = list.current.find((x) => x.id === id);
    if (!p) return;
    await commit(list.current.filter((x) => x.id !== id));
    deletePhotoFiles(p);
  }, [commit]);

  const value = useMemo<Store>(
    () => ({ ready, settings, set, photos, addPhotos, removePhoto, pending, setPending, manual, setManual }),
    [ready, settings, set, photos, addPhotos, removePhoto, pending, manual],
  );
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
