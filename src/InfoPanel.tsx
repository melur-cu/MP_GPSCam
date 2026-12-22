import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { Pressable, ScrollView, View } from 'react-native';
import { useStore } from './store';
import type { FieldKey, StampSize, StampStyle } from './types';
import { Button, C, IconButton, Segment, T } from './ui';

export const FIELD_NAMES: Record<FieldKey, string> = { place: 'Address', coords: 'Coordinates', alt: 'Altitude, accuracy', heading: 'Compass (approx.)', time: 'Date and time', note: 'Note', tile: 'Map' };

/** A checklist that floats over the viewfinder, at the opposite end from the stamp so each change can be seen. */
export function InfoPanel({ maxHeight, onClose }: { maxHeight: number; onClose: () => void }) {
  const { settings: s, set } = useStore();
  const atTop = s.posY > 0.5;
  return (
    <View style={{ position: 'absolute', left: 8, right: 8, ...(atTop ? { top: 8 } : { bottom: 8 }), maxHeight, borderRadius: 16, backgroundColor: 'rgba(20,20,17,0.94)', borderWidth: 1, borderColor: C.edge }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', paddingLeft: 14, paddingRight: 4, paddingTop: 4 }}>
        <T bold style={{ flex: 1 }}>Info on the photo</T>
        <IconButton icon="close" label="Close checklist" onPress={onClose} style={{ backgroundColor: 'transparent' }} />
      </View>
      <ScrollView contentContainerStyle={{ paddingHorizontal: 14, paddingBottom: 12 }}>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
          {(Object.keys(FIELD_NAMES) as FieldKey[]).map((k) => {
            const on = s.fields[k];
            return (
              <Pressable key={k} accessibilityRole="checkbox" accessibilityState={{ checked: on }} onPress={() => set({ fields: { ...s.fields, [k]: !on } })}
                style={{ width: '50%', minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                <MaterialCommunityIcons name={on ? 'checkbox-marked' : 'checkbox-blank-outline'} size={24} color={on ? C.yellow : C.soft} />
                <T size={15} style={{ flex: 1 }}>{FIELD_NAMES[k]}</T>
              </Pressable>
            );
          })}
        </View>
        <Segment<StampStyle> options={{ card: 'Card', strip: 'Strip', plain: 'Plain' }} value={s.style} onChange={(style) => set({ style })} />
        <Segment<StampSize> options={{ small: 'Small', medium: 'Medium', large: 'Large' }} value={s.size} onChange={(size) => set({ size })} />
        <T size={14} color={C.soft} style={{ marginTop: 10 }}>{s.style === 'card' ? 'Drag the stamp on the picture to move it.' : 'Drag the stamp to move it. The map shows on the Card style only.'}</T>
        <Button title="Put the stamp back at the bottom" onPress={() => set({ posX: 0, posY: 1 })} style={{ marginTop: 10 }} />
      </ScrollView>
    </View>
  );
}
