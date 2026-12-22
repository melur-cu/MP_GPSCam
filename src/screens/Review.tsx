import { useEffect, useState } from 'react';
import { Alert } from 'react-native';
import { useNav } from '../nav';
import { Page } from '../Page';
import { savePhoto, toPhoneGallery } from '../photos';
import { StampedImage } from '../StampedImage';
import { useStore } from '../store';
import { Button, C, Chip, Field, Row, T } from '../ui';

export function ReviewScreen() {
  const nav = useNav();
  const { pending: p, setPending, settings: s, set, addPhotos } = useStore();
  const [busy, setBusy] = useState(false);
  useEffect(() => { if (!p) nav.back(); }, []);
  if (!p) return null;
  const meta = p.meta;
  const edit = (patch: Partial<typeof meta>) => setPending({ ...p, meta: { ...meta, ...patch } });
  const save = async () => {
    setBusy(true);
    try {
      const photo = await savePhoto(p.uri, p.w, p.h, meta, s);
      await addPhotos([photo]);
      if (s.saveToGallery && !(await toPhoneGallery(photo).catch(() => false)))
        Alert.alert('Saved in MP_GPSCam', 'It was not copied to your phone’s gallery. Allow photo access in your phone settings, or switch this off in Settings.');
      nav.replace({ name: 'photo', id: photo.id });
      setPending(null);
    } catch (e) {
      setBusy(false);
      Alert.alert('The photo was not saved', e instanceof Error && e.message ? e.message : 'Check that your phone has free space, then try again.');
    }
  };
  return (
    <Page title="Check photo" onBack={nav.back} picture={(w, h) => <StampedImage uri={p.uri} w={p.w} h={p.h} maxW={w} maxH={h} meta={meta} settings={s} onMove={(posX, posY) => set({ posX, posY })} />}>
      <T size={14} color={C.soft} style={{ marginTop: 8, textAlign: 'center' }}>Drag the stamp to move it.</T>
      {meta.lat == null && <T color={C.weak} style={{ marginTop: 12 }}>{p.uploaded ? 'This photo has no location in its file.' : 'There was no GPS position when this was taken.'} Add one, or save it marked “Location not recorded”.</T>}
      <Field label="Note" value={meta.note} onChangeText={(note) => edit({ note })} maxLength={120} />
      {s.projectsOn && s.projects.length > 0 && <>
        <T size={14} color={C.soft} style={{ marginTop: 14 }}>Project</T>
        <Row style={{ marginTop: 6 }}>{['', ...s.projects].map((n) => <Chip key={n} title={n || 'None'} on={n === meta.project} onPress={() => edit({ project: n })} />)}</Row>
      </>}
      <Row>
        <Button title={meta.lat == null ? 'Add location' : 'Change location'} icon="map-marker-outline" onPress={() => nav.push({ name: 'location', pending: true })} />
        <Button title={p.uploaded ? 'Discard' : 'Retake'} onPress={nav.back} />
      </Row>
      <Row><Button main title={busy ? 'Saving…' : 'Save photo'} disabled={busy} onPress={save} /></Row>
    </Page>
  );
}
