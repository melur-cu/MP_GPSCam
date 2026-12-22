import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { CameraView, useCameraPermissions, type CameraType, type FlashMode } from 'expo-camera';
import { Image } from 'expo-image';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Alert, Linking, Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { metres } from '../format';
import { useNav } from '../nav';
import { normalise, photoUri } from '../photos';
import { InfoPanel } from '../InfoPanel';
import { playSound, prepareSound } from '../sound';
import { StampOverlay } from '../StampedImage';
import { useStore } from '../store';
import type { Meta } from '../types';
import { extras, upload } from '../upload';
import type { Gps, GpsState } from '../useGps';
import { Button, C, IconButton, T } from '../ui';

const SIGNAL: Record<GpsState, [string, string]> = {
  asking: [C.weak, 'Asking for location'], refused: [C.bad, 'Location is off for this app'], off: [C.bad, 'Turn on location'],
  searching: [C.bad, 'Finding your location'], weak: [C.weak, ''], good: [C.good, ''],
};
const FLASH: FlashMode[] = ['off', 'auto', 'on'];

export function CameraScreen({ gps }: { gps: Gps }) {
  const nav = useNav();
  const { settings: s, set, photos, setPending, manual, addPhotos } = useStore();
  const [perm, askCamera] = useCameraPermissions();
  const [facing, setFacing] = useState<CameraType>('back');
  const [flash, setFlash] = useState<FlashMode>('off');
  const [zoom, setZoom] = useState(0);
  const [now, setNow] = useState(Date.now());
  const [busy, setBusy] = useState('');
  const [live, setLive] = useState(false);
  const [panel, setPanel] = useState(false);
  const cam = useRef<CameraView>(null);
  const ins = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const wide = width > height;

  useEffect(() => { const t = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(t); }, []);
  useEffect(() => { if (perm && !perm.granted && perm.canAskAgain) askCamera(); }, [perm?.status]);

  useEffect(() => { if (s.soundOn) prepareSound(s.sound); }, [s.soundOn, s.sound]);

  const meta = useMemo<Meta>(() => {
    const f = gps.fix;
    return {
      ...extras(s), note: s.note, time: now, late: false, heading: s.fields.heading ? gps.heading : null,
      ...(manual
        ? { ...manual, acc: null, how: 'Location entered by hand' }
        : { lat: f?.lat ?? null, lon: f?.lon ?? null, alt: f?.alt ?? null, acc: f?.acc ?? null, place: gps.place, how: f?.mocked ? 'Simulated location' : '' }),
    };
  }, [s, now, gps.fix, gps.heading, gps.place, manual]);

  const shoot = async () => {
    if (busy || !live) return;
    setBusy('Saving…');
    if (s.soundOn) playSound(s.sound);
    const taken = { ...meta, time: Date.now() };
    try {
      const p = await cam.current?.takePictureAsync({ quality: 1, shutterSound: false });
      if (!p) throw new Error();
      setPending({ ...(await normalise(p.uri)), meta: taken, uploaded: false });
      nav.push({ name: 'review' });
    } catch {
      Alert.alert('The photo was not taken', 'Please try again.');
    } finally {
      setBusy('');
    }
  };

  // The finder keeps the 4:3 shape of the saved picture in both orientations.
  const roomW = wide ? width - ins.left - ins.right - 250 : width;
  const roomH = wide ? height : height - ins.top - ins.bottom - 220;
  const ratio = wide ? 4 / 3 : 3 / 4;
  const W = Math.round(Math.min(roomW, roomH * ratio));
  const H = Math.round(W / ratio);
  const [dot, word] = manual ? [C.weak, 'Entered by hand'] : SIGNAL[gps.state];
  const label = manual ? `${word}${manual.place ? ': ' + manual.place : ''}` : word || `±${metres(Math.max(1, gps.fix?.acc ?? 0), s)}  ${gps.place}`;

  const top = (
    <View style={wide ? st.side : [st.bar, { paddingTop: ins.top + 6 }]}>
      <Pressable accessibilityRole="button" accessibilityLabel={`Location. ${label}`} onPress={() => nav.push({ name: 'location' })} style={[st.signal, !wide && { flex: 1 }]}>
        <View style={{ width: 12, height: 12, borderRadius: 6, backgroundColor: dot }} />
        <T size={14} lines={wide ? 3 : 1} style={{ flex: 1 }}>{label}</T>
      </Pressable>
      <View style={{ flexDirection: 'row', gap: 6, flexWrap: 'wrap' }}>
        <IconButton icon={flash === 'off' ? 'flash-off' : flash === 'on' ? 'flash' : 'flash-auto'} label={`Flash ${flash}`} onPress={() => setFlash(FLASH[(FLASH.indexOf(flash) + 1) % 3])} />
        <IconButton icon="camera-flip-outline" label="Switch camera" onPress={() => { setLive(false); setFacing(facing === 'back' ? 'front' : 'back'); }} />
        <IconButton icon="cog-outline" label="Settings" onPress={() => nav.push({ name: 'settings' })} />
      </View>
    </View>
  );
  const tools = (
    <View style={wide ? { alignItems: 'center', justifyContent: 'space-evenly', width: 100 } : { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-evenly', flex: 1 }}>
      <Pressable accessibilityRole="button" accessibilityLabel="Open gallery" onPress={() => nav.push({ name: 'gallery' })} style={st.square}>
        {photos[0] ? <Image source={{ uri: photoUri(photos[0].file) }} style={{ width: 58, height: 58 }} /> : <MaterialCommunityIcons name="image-multiple-outline" size={26} color={C.text} />}
      </Pressable>
      <Pressable accessibilityRole="button" accessibilityLabel="Take photo" disabled={!live || !!busy} onPress={shoot} style={({ pressed }) => [st.shutter, (pressed || !live || !!busy) && { opacity: 0.55 }]}>
        <View style={st.core} />
      </Pressable>
      <Pressable accessibilityRole="button" accessibilityLabel="Stamp style" onPress={() => nav.push({ name: 'stamp' })} style={st.square}>
        <MaterialCommunityIcons name="card-text-outline" size={26} color={C.text} />
      </Pressable>
    </View>
  );
  const uploader = <Button title="Upload photos" icon="upload" disabled={!!busy} style={{ flexGrow: 0, alignSelf: 'center', borderWidth: 0 }}
    onPress={() => upload(s, { setPending, addPhotos, nav, progress: setBusy, many: 'push' })} />;

  return (
    <View style={{ flex: 1, flexDirection: wide ? 'row' : 'column', paddingLeft: wide ? ins.left : 0, paddingRight: wide ? ins.right : 0 }}>
      {wide ? <View style={{ width: 150, justifyContent: 'space-between', paddingVertical: 12 }}>{top}{uploader}</View> : top}
      <View style={wide ? { flex: 1, alignItems: 'center', justifyContent: 'center' } : { alignItems: 'center' }}>
        <View style={{ width: W, height: H, backgroundColor: '#000', overflow: 'hidden' }}>
          {perm?.granted ? (
            <CameraView ref={cam} style={{ width: W, height: H }} facing={facing} flash={flash} zoom={zoom} ratio="4:3" animateShutter
              onCameraReady={() => setLive(true)} onMountError={() => Alert.alert('The camera could not start', 'Close other camera apps and try again.')} />
          ) : (
            <View style={{ flex: 1, justifyContent: 'center', padding: 28, gap: 16 }}>
              <T style={{ textAlign: 'center' }}>MP_GPSCam needs the camera to take photos. You can still upload pictures without it.</T>
              {perm && !perm.canAskAgain && <Button main title="Open phone settings" onPress={() => Linking.openSettings()} style={{ flexGrow: 0 }} />}
              {perm?.canAskAgain && <Button main title="Allow camera" onPress={askCamera} style={{ flexGrow: 0 }} />}
            </View>
          )}
          {s.grid && [1, 2].map((i) => <View key={i} pointerEvents="none" style={[StyleSheet.absoluteFill, { opacity: 0.55 }]}>
            <View style={{ position: 'absolute', left: (W * i) / 3, width: 1, height: H, backgroundColor: '#fff' }} /><View style={{ position: 'absolute', top: (H * i) / 3, height: 1, width: W, backgroundColor: '#fff' }} /></View>)}
          <StampOverlay w={W} h={H} meta={meta} settings={s} onMove={(posX, posY) => set({ posX, posY })} />
          <View pointerEvents="box-none" style={[{ position: 'absolute', left: 10, right: 10, flexDirection: 'row', justifyContent: 'space-between', gap: 8 }, s.posY > 0.5 ? { top: 10 } : { bottom: 10 }]}>
            {s.projectsOn ? <Pressable accessibilityRole="button" onPress={() => nav.push({ name: 'project' })} style={st.tag}><T size={14} lines={1}>{s.project ? `Project: ${s.project}` : 'Add to a project'}</T></Pressable> : <View />}
            <Pressable accessibilityRole="button" accessibilityLabel="Choose the info on the photo" onPress={() => setPanel(true)} style={[st.tag, { flexShrink: 0, flexDirection: 'row', alignItems: 'center', gap: 6 }]}><MaterialCommunityIcons name="format-list-checks" size={20} color={C.text} /><T size={14}>Info</T></Pressable>
            <Pressable accessibilityRole="button" accessibilityLabel="Zoom" onPress={() => setZoom(zoom >= 0.3 ? 0 : zoom + 0.1)} style={[st.tag, { flexShrink: 0 }]}><T size={14}>{zoom ? `Zoom ${Math.round(zoom * 10)}` : 'Zoom off'}</T></Pressable>
          </View>
          {panel && <InfoPanel maxHeight={wide ? H - 16 : H * 0.62} onClose={() => setPanel(false)} />}
          {!!busy && <View style={st.busy}><T bold>{busy}</T></View>}
        </View>
      </View>
      {!wide && uploader}
      {wide ? tools : <View style={{ flex: 1, paddingBottom: ins.bottom }}>{tools}</View>}
    </View>
  );
}
const st = StyleSheet.create({
  bar: { flexDirection: 'row', gap: 8, paddingHorizontal: 12, paddingBottom: 8, alignItems: 'center' },
  side: { gap: 10, paddingHorizontal: 10 },
  signal: { minHeight: 46, borderRadius: 23, backgroundColor: C.chip, flexDirection: 'row', alignItems: 'center', gap: 9, paddingHorizontal: 14, paddingVertical: 6 },
  square: { width: 58, height: 58, borderRadius: 14, backgroundColor: C.chip, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  shutter: { width: 80, height: 80, borderRadius: 40, borderWidth: 4, borderColor: '#fff', padding: 4 },
  core: { flex: 1, borderRadius: 40, backgroundColor: C.yellow },
  tag: { minHeight: 44, borderRadius: 22, backgroundColor: 'rgba(21,20,15,0.85)', paddingHorizontal: 15, justifyContent: 'center', flexShrink: 1 },
  busy: { ...StyleSheet.absoluteFill, backgroundColor: 'rgba(0,0,0,0.6)', alignItems: 'center', justifyContent: 'center' } as object,
});
