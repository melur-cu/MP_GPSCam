import { useMemo } from 'react';
import { View } from 'react-native';
import { useNav } from '../nav';
import { Page } from '../Page';
import { StampOverlay } from '../StampedImage';
import { useStore } from '../store';
import type { FieldKey, Meta, StampStyle } from '../types';
import { extras } from '../upload';
import { C, Field, Segment, T, Toggle } from '../ui';

const NAMES: Record<FieldKey, string> = { place: 'Address', coords: 'Coordinates', alt: 'Altitude and accuracy', heading: 'Compass direction (approximate)', time: 'Date and time', note: 'Note', tile: 'Location tile (Card only)' };

export function StampScreen() {
  const nav = useNav();
  const { settings: s, set } = useStore();
  const meta = useMemo<Meta>(() => ({ ...extras(s), lat: 12.9763, lon: 77.5929, alt: 920, acc: 4, heading: 45, place: 'Cubbon Park, Bengaluru, India', note: s.note, time: Date.now(), late: false, how: '' }), [s]);
  return (
    <Page title="Stamp" onBack={nav.back} picture={(w, h) => {
      const W = Math.min(w, (Math.min(h, 260) * 4) / 3);
      return <View style={{ alignSelf: 'center' }}><View style={{ width: W, height: W * 0.75, backgroundColor: '#5b8fa8', borderRadius: 10, overflow: 'hidden' }}><StampOverlay w={W} h={W * 0.75} meta={meta} settings={s} /></View><T size={13} color={C.soft} style={{ marginTop: 5 }}>Example place</T></View>;
    }}>
      <Segment<StampStyle> options={{ card: 'Card', strip: 'Strip', plain: 'Plain' }} value={s.style} onChange={(style) => set({ style })} />
      <View style={{ marginTop: 8 }}>
        {(Object.keys(NAMES) as FieldKey[]).map((k) => <Toggle key={k} title={NAMES[k]} value={s.fields[k]} onChange={(v) => set({ fields: { ...s.fields, [k]: v } })} />)}
      </View>
      <Field label="Note on every new photo" value={s.note} onChangeText={(note) => set({ note })} maxLength={120} />
      <T size={14} color={C.soft} style={{ marginTop: 16 }}>Coordinates</T>
      <Segment options={{ dec: 'Decimal', dms: 'Deg, min, sec' }} value={s.dms ? 'dms' : 'dec'} onChange={(k) => set({ dms: k === 'dms' })} />
      <T size={14} color={C.soft} style={{ marginTop: 16 }}>Distances</T>
      <Segment options={{ m: 'Metres', ft: 'Feet' }} value={s.feet ? 'ft' : 'm'} onChange={(k) => set({ feet: k === 'ft' })} />
    </Page>
  );
}
