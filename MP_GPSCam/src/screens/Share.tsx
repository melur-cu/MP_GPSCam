import * as Clipboard from 'expo-clipboard';
import * as Sharing from 'expo-sharing';
import { useEffect, useMemo, useState } from 'react';
import { Alert, View } from 'react-native';
import { caption, hideLocation } from '../format';
import { useNav } from '../nav';
import { Page } from '../Page';
import { photoUri, shareCopy } from '../photos';
import { StampedImage } from '../StampedImage';
import { useStore } from '../store';
import { Button, C, Row, Segment, T } from '../ui';

export function ShareScreen({ id }: { id: string }) {
  const nav = useNav();
  const { photos, settings: s } = useStore();
  const [mode, setMode] = useState<'with' | 'without'>('with');
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState(false);
  const p = photos.find((x) => x.id === id);
  const m = useMemo(() => p && (mode === 'with' ? p.meta : hideLocation(p.meta)), [p, mode]);
  useEffect(() => { if (!p) nav.back(); }, [!p]);
  if (!p || !m) return null;
  const text = caption(m, s);
  const send = async () => {
    setBusy(true);
    try { await Sharing.shareAsync(await shareCopy(p, m, s), { mimeType: 'image/jpeg', UTI: 'public.jpeg', dialogTitle: 'Share photo' }); } catch { Alert.alert('The photo could not be shared', 'Please try again.'); }
    setBusy(false);
  };
  return (
    <Page title="Share" onBack={nav.back} picture={(w, h) => <StampedImage uri={photoUri(p.raw)} w={p.w} h={p.h} maxW={w} maxH={h} meta={m} settings={s} />}>
      <Segment options={{ with: 'With location', without: 'Without location' }} value={mode} onChange={setMode} />
      {mode === 'without' && <T size={14} color={C.soft} style={{ marginTop: 10 }}>The address, coordinates and the location inside the file are removed. The project, note and the picture itself can still give a place away.</T>}
      <Row><Button main title={busy ? 'Preparing…' : 'Share photo'} icon="share-variant" disabled={busy} onPress={send} /></Row>
      <View style={{ backgroundColor: C.panel, borderRadius: 10, padding: 13, marginTop: 14 }}><T size={15}>{text}</T></View>
      <Row><Button title={copied ? 'Copied' : 'Copy caption'} icon="content-copy" onPress={async () => { await Clipboard.setStringAsync(text); setCopied(true); setTimeout(() => setCopied(false), 1800); }} /></Row>
    </Page>
  );
}
