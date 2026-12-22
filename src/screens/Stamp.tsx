import { useMemo } from 'react';
import { View } from 'react-native';
import { FIELD_NAMES } from '../InfoPanel';
import { clearMap } from '../map';
import { useNav } from '../nav';
import { Page } from '../Page';
import { StampOverlay } from '../StampedImage';
import { useStore } from '../store';
import type { FieldKey, Meta, StampSize, StampStyle } from '../types';
import { extras } from '../upload';
import { C, Field, Segment, T, Toggle } from '../ui';

export function StampScreen() {
  const nav = useNav();
  const { settings: s, set } = useStore();
  const meta = useMemo<Meta>(() => ({ ...extras(s), lat: 12.9763, lon: 77.5929, alt: 920, acc: 4, heading: 45, place: 'Cubbon Park, Bengaluru, India', note: s.note, time: Date.now(), late: false, how: '' }), [s]);
  return (
    <Page title="Stamp" onBack={nav.back} picture={(w, h) => {
      const W = Math.min(w, (Math.min(h, 260) * 4) / 3);
      return <View style={{ alignSelf: 'center' }}><View style={{ width: W, height: W * 0.75, backgroundColor: '#5b8fa8', borderRadius: 10, overflow: 'hidden' }}><StampOverlay w={W} h={W * 0.75} meta={meta} settings={s} onMove={(posX, posY) => set({ posX, posY })} /></View><T size={13} color={C.soft} style={{ marginTop: 5 }}>Example place. Drag the stamp to move it.</T></View>;
    }}>
      <Segment<StampStyle> options={{ card: 'Card', strip: 'Strip', plain: 'Plain' }} value={s.style} onChange={(style) => set({ style })} />
      <Segment<StampSize> options={{ small: 'Small', medium: 'Medium', large: 'Large' }} value={s.size} onChange={(size) => set({ size })} />
      <View style={{ marginTop: 8 }}>
        {(Object.keys(FIELD_NAMES) as FieldKey[]).map((k) => <Toggle key={k} title={FIELD_NAMES[k]} value={s.fields[k]} onChange={(v) => set({ fields: { ...s.fields, [k]: v } })} />)}
      </View>
      <Toggle title="Street map" detail="Shown on the Card stamp. Needs internet, and sends the area of the photo to OpenStreetMap. When off or offline, a coordinate grid is shown." value={s.mapOn} onChange={(mapOn) => { set({ mapOn }); if (!mapOn) clearMap(true); }} />
      <Field label="Note on every new photo" value={s.note} onChangeText={(note) => set({ note })} maxLength={120} />
      <T size={14} color={C.soft} style={{ marginTop: 16 }}>Coordinates</T>
      <Segment options={{ dec: 'Decimal', dms: 'Deg, min, sec' }} value={s.dms ? 'dms' : 'dec'} onChange={(k) => set({ dms: k === 'dms' })} />
      <T size={14} color={C.soft} style={{ marginTop: 16 }}>Distances</T>
      <Segment options={{ m: 'Metres', ft: 'Feet' }} value={s.feet ? 'ft' : 'm'} onChange={(k) => set({ feet: k === 'ft' })} />
    </Page>
  );
}
