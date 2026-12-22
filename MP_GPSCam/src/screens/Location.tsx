import { useState } from 'react';
import { Alert, Linking } from 'react-native';
import { coords, metres, parseCoords } from '../format';
import { useNav } from '../nav';
import { Page } from '../Page';
import { useStore } from '../store';
import { address, type Gps } from '../useGps';
import { Button, C, Field, Row, T } from '../ui';

export function LocationScreen({ gps, forPending }: { gps: Gps; forPending: boolean }) {
  const nav = useNav();
  const { settings: s, manual, setManual, pending, setPending } = useStore();
  const [at, setAt] = useState('');
  const [place, setPlace] = useState('');
  const [alt, setAlt] = useState('');
  const [busy, setBusy] = useState(false);

  const use = async () => {
    const p = parseCoords(at);
    if (!p) return Alert.alert('Check the coordinates', 'Type latitude, then longitude, such as 12.97160, 77.59460.');
    const a = alt.trim();
    if (a && !Number.isFinite(Number(a))) return Alert.alert('Check the altitude', 'It must be a number, in metres.');
    setBusy(true);
    const m = { ...p, alt: a ? Number(a) : null, place: place.trim() || (await address(p.lat, p.lon)) };
    if (forPending && pending) setPending({ ...pending, meta: { ...pending.meta, ...m, acc: null, heading: null, how: 'Location entered by hand' } });
    else setManual(m);
    nav.back();
  };
  const f = gps.fix;
  const say = {
    asking: 'Waiting for permission.', refused: 'Location is switched off for MP_GPSCam. Photos will say “Location not recorded”.',
    off: 'Location is switched off on this phone.', searching: 'Finding your location. Move near a window or outdoors.', weak: 'Weak signal. Wait a moment for a better position, or shoot now.', good: 'Good signal.',
  }[gps.state];
  return (
    <Page title={forPending ? 'Photo location' : 'Location'} onBack={nav.back}>
      {!forPending && <>
        <T size={18} bold>{manual ? coords(manual, s) : coords({ lat: f?.lat ?? null, lon: f?.lon ?? null }, s)}</T>
        <T color={C.soft} style={{ marginTop: 4 }}>{manual ? 'Entered by hand. New photos use this place.' : `${say}${f?.acc != null ? ` Accuracy ±${metres(Math.max(1, f.acc), s)}.` : ''}`}</T>
        {!manual && !!gps.place && <T style={{ marginTop: 6 }}>{gps.place}</T>}
        {manual && <Row><Button main title="Use live GPS" icon="crosshairs-gps" onPress={() => { setManual(null); nav.back(); }} /></Row>}
        {!manual && gps.state === 'refused' && <Row><Button main title="Allow location" onPress={async () => { const r = await gps.ask(); if (!r.granted && !r.canAskAgain) Linking.openSettings(); }} /></Row>}
      </>}
      <T size={18} bold style={{ marginTop: forPending ? 4 : 26 }}>Enter a place yourself</T>
      <Field label="Coordinates" value={at} onChangeText={setAt} placeholder="12.97160, 77.59460" autoCapitalize="none" autoCorrect={false} />
      <Field label="Place name (optional)" value={place} onChangeText={setPlace} maxLength={120} />
      <Field label="Altitude in metres (optional)" value={alt} onChangeText={setAlt} keyboardType="numbers-and-punctuation" />
      <Row><Button main={!manual} title={busy ? 'Looking up address…' : 'Use this location'} disabled={busy} onPress={use} /></Row>
      <T size={14} color={C.soft} style={{ marginTop: 12 }}>The stamp will say “Location entered by hand”.</T>
    </Page>
  );
}
