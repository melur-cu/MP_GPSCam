import { Image } from 'expo-image';
import * as Sharing from 'expo-sharing';
import { useMemo, useState } from 'react';
import { Alert, Pressable, View } from 'react-native';
import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { coords, dateTime } from '../format';
import { useNav } from '../nav';
import { Page } from '../Page';
import { photoUri } from '../photos';
import { makeReport } from '../report';
import { useStore } from '../store';
import { Button, C, Field, Row, T, Toggle } from '../ui';

export function ReportScreen({ project }: { project: string }) {
  const nav = useNav();
  const { photos, settings: s } = useStore();
  const list = useMemo(() => photos.filter((p) => !project || p.meta.project === project).sort((a, b) => a.meta.time - b.meta.time), [photos, project]);
  const [title, setTitle] = useState(project || 'Photo report');
  const [place, setPlace] = useState(true);
  const [off, setOff] = useState<Set<string>>(new Set());
  const [busy, setBusy] = useState('');
  const chosen = list.filter((p) => !off.has(p.id));
  const make = async () => {
    try {
      const uri = await makeReport(chosen, title.trim() || 'Photo report', place, s, (n) => setBusy(`Adding photo ${n} of ${chosen.length}`));
      await Sharing.shareAsync(uri, { mimeType: 'application/pdf', UTI: 'com.adobe.pdf' });
    } catch { Alert.alert('The report could not be made', 'Try again with fewer photos.'); }
    setBusy('');
  };
  return (
    <Page title="PDF report" onBack={nav.back}>
      <Field label="Title" value={title} onChangeText={setTitle} maxLength={80} />
      <Toggle title="Include locations" value={place} onChange={setPlace} />
      <Row><Button main icon="file-pdf-box" disabled={!!busy || !chosen.length} title={busy || `Make PDF with ${chosen.length} photo${chosen.length === 1 ? '' : 's'}`} onPress={make} /></Row>
      <Row><Button title={off.size ? 'Choose all' : 'Choose none'} onPress={() => setOff(off.size ? new Set() : new Set(list.map((p) => p.id)))} /></Row>
      {list.map((p) => {
        const on = !off.has(p.id);
        return (
          <Pressable key={p.id} accessibilityRole="checkbox" accessibilityState={{ checked: on }} onPress={() => setOff((o) => { const n = new Set(o); if (on) n.add(p.id); else n.delete(p.id); return n; })}
            style={{ flexDirection: 'row', gap: 12, alignItems: 'center', paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: C.line }}>
            <Image source={{ uri: photoUri(p.file) }} style={{ width: 48, height: 48, borderRadius: 6 }} />
            <View style={{ flex: 1 }}><T size={15} lines={1}>{p.meta.place || coords(p.meta, s)}</T><T size={13} color={C.soft}>{dateTime(p.meta.time).split(' GMT')[0]}</T></View>
            <MaterialCommunityIcons name={on ? 'checkbox-marked' : 'checkbox-blank-outline'} size={26} color={on ? C.yellow : C.soft} />
          </Pressable>
        );
      })}
    </Page>
  );
}
