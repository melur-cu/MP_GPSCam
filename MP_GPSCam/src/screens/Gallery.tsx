import { File, Paths } from 'expo-file-system';
import { Image } from 'expo-image';
import * as Sharing from 'expo-sharing';
import { useMemo, useState } from 'react';
import { Alert, FlatList, Pressable, ScrollView, TextInput, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { coords, csv, dateTime } from '../format';
import { useNav } from '../nav';
import { photoUri } from '../photos';
import { useStore } from '../store';
import { upload } from '../upload';
import { Button, C, Chip, Header, T } from '../ui';

export function GalleryScreen() {
  const nav = useNav();
  const { photos, settings: s, setPending, addPhotos } = useStore();
  const [q, setQ] = useState('');
  const [project, setProject] = useState('');
  const [busy, setBusy] = useState('');
  const i = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const cols = width > height ? 4 : 2;
  const room = width - i.left - i.right - 32;
  const cell = (room - 10 * (cols - 1)) / cols;
  const groups = s.projectsOn ? [...new Set([...s.projects, ...photos.map((p) => p.meta.project).filter(Boolean)])] : [];
  const list = useMemo(() => photos.filter((p) => (!project || p.meta.project === project)
    && [p.meta.place, p.meta.note, p.meta.project, dateTime(p.meta.time), coords(p.meta, s)].join(' ').toLowerCase().includes(q.trim().toLowerCase())), [photos, project, q, s]);

  const exportList = async () => {
    try {
      const f = new File(Paths.cache, 'MP_GPSCam photos.csv');
      if (f.exists) f.delete();
      await f.write(csv(list.map((p) => p.meta)));
      await Sharing.shareAsync(f.uri, { mimeType: 'text/csv', UTI: 'public.comma-separated-values-text' });
    } catch { Alert.alert('The list could not be exported', 'Please try again.'); }
  };
  return (
    <View style={{ flex: 1 }}>
      <Header title="Gallery" onBack={nav.back}><Button main title="Upload" disabled={!!busy} style={{ flexGrow: 0 }} onPress={() => upload(s, { setPending, addPhotos, nav, progress: setBusy, many: 'stay' })} /></Header>
      <View style={{ paddingLeft: i.left + 16, paddingRight: i.right + 16, gap: 10, paddingBottom: 10 }}>
        <TextInput accessibilityLabel="Search photos" placeholder="Search place, note or date" placeholderTextColor="#9b9888" value={q} onChangeText={setQ} style={{ minHeight: 48, borderWidth: 1, borderColor: C.edge, borderRadius: 10, backgroundColor: C.panel, color: '#fff', paddingHorizontal: 12, fontSize: 16 }} />
        {groups.length > 0 && <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>{['', ...groups].map((g) => <Chip key={g} title={g || 'All'} on={g === project} onPress={() => setProject(g)} />)}</ScrollView>}
        {list.length > 0 && <View style={{ flexDirection: 'row', gap: 8 }}>
          {s.reportOn && <Button title="Make report" icon="file-document-outline" onPress={() => nav.push({ name: 'report', project })} />}
          <Button title="Export list" icon="table" onPress={exportList} />
        </View>}
        {!!busy && <T bold color={C.yellow}>{busy}</T>}
      </View>
      <FlatList key={cols} data={list} numColumns={cols} keyExtractor={(p) => p.id} columnWrapperStyle={{ gap: 10 }}
        contentContainerStyle={{ paddingLeft: i.left + 16, paddingRight: i.right + 16, paddingBottom: i.bottom + 24, gap: 12 }}
        ListEmptyComponent={<T color={C.soft}>{photos.length ? 'No photo matches.' : 'No photos yet. Take one, or upload pictures you already have.'}</T>}
        renderItem={({ item: p }) => (
          <Pressable accessibilityRole="button" onPress={() => nav.push({ name: 'photo', id: p.id })} style={{ width: cell }}>
            <Image source={{ uri: photoUri(p.file) }} recyclingKey={p.id} contentFit="cover" style={{ width: cell, height: cell, borderRadius: 10, backgroundColor: C.panel }} />
            <T size={14} lines={2} style={{ marginTop: 5 }}>{p.meta.place || coords(p.meta, s)}</T>
            <T size={13} color={C.soft}>{dateTime(p.meta.time).split(' GMT')[0]}</T>
          </Pressable>
        )} />
    </View>
  );
}
