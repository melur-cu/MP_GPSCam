import * as Clipboard from 'expo-clipboard';
import { Image } from 'expo-image';
import * as Sharing from 'expo-sharing';
import { useEffect, useState } from 'react';
import { Alert, Linking, View } from 'react-native';
import { coords, facing, mapUrl, quality, timeLine } from '../format';
import { useNav } from '../nav';
import { Page } from '../Page';
import { photoUri, shareCopy, toPhoneGallery } from '../photos';
import { useStore } from '../store';
import { Button, C, Row, T } from '../ui';

export function PhotoScreen({ id }: { id: string }) {
  const nav = useNav();
  const { photos, settings: s, removePhoto } = useStore();
  const [copied, setCopied] = useState(false);
  const p = photos.find((x) => x.id === id);
  useEffect(() => { if (!p) nav.back(); }, [!p]);
  if (!p) return null;
  const m = p.meta;
  const send = async () => {
    if (s.shareOn) return nav.push({ name: 'share', id });
    try { await Sharing.shareAsync(await shareCopy(p, m, s), { mimeType: 'image/jpeg', UTI: 'public.jpeg' }); } catch { Alert.alert('The photo could not be shared', 'Please try again.'); }
  };
  const lines = [['Address', m.place], ['Location', coords(m, s)], ['Quality', quality(m, s)], ['Direction', facing(m.heading)], ['Time', timeLine(m)], ['Project', m.project], ['Note', m.note]].filter(([, v]) => v);
  return (
    <Page title="Photo" onBack={nav.back} picture={(w, h) => {
      const k = Math.min(w / p.w, h / p.h);
      return <Image source={{ uri: photoUri(p.file) }} accessibilityLabel="Photo with location stamp" style={{ width: p.w * k, height: p.h * k, borderRadius: 10, alignSelf: 'center' }} />;
    }}>
      <Row>
        <Button main title="Share" icon="share-variant" onPress={send} />
        <Button title="Save to phone" icon="download" onPress={async () => { const ok = await toPhoneGallery(p).catch(() => false); Alert.alert(ok ? 'Saved to your phone’s gallery' : 'It was not saved', ok ? '' : 'Allow photo access in your phone settings.'); }} />
      </Row>
      <Row style={{ marginTop: 8 }}>
        {m.lat != null && <Button title={copied ? 'Copied' : 'Copy location'} onPress={async () => { await Clipboard.setStringAsync(`${m.lat!.toFixed(6)}, ${m.lon!.toFixed(6)}`); setCopied(true); setTimeout(() => setCopied(false), 1800); }} />}
        {m.lat != null && <Button title="Open map" onPress={() => Linking.openURL(mapUrl(m)).catch(() => {})} />}
        <Button title="Delete" onPress={() => Alert.alert('Delete this photo?', 'It is removed from MP_GPSCam and cannot be undone. A copy in your phone’s gallery stays there.', [{ text: 'Cancel', style: 'cancel' }, { text: 'Delete', style: 'destructive', onPress: () => removePhoto(id) }])} />
      </Row>
      {lines.map(([k, v]) => <View key={k} style={{ flexDirection: 'row', gap: 12, marginTop: 10 }}><T size={15} color={C.soft} style={{ width: 80 }}>{k}</T><T size={15} style={{ flex: 1 }}>{v}</T></View>)}
    </Page>
  );
}
