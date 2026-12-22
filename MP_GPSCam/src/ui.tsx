import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import type { ComponentProps, ReactNode } from 'react';
import { Pressable, StyleSheet, Switch, Text, TextInput, View, type StyleProp, type TextInputProps, type ViewStyle } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

export const C = { bg: '#141411', panel: '#23221d', chip: '#2c2b25', line: '#3a392f', edge: '#6b685a', text: '#f7f6ef', soft: '#cfccbb', yellow: '#ffd400', ink: '#15140f', good: '#53d06b', weak: '#ff9d2e', bad: '#ff6a5a' };
export type IconName = ComponentProps<typeof MaterialCommunityIcons>['name'];

export function T({ children, size = 16, bold, color = C.text, style, lines }: { children: ReactNode; size?: number; bold?: boolean; color?: string; style?: ComponentProps<typeof Text>['style']; lines?: number }) {
  return <Text numberOfLines={lines} style={[{ fontSize: size, color, fontWeight: bold ? '700' : '400' }, style]}>{children}</Text>;
}
export function IconButton({ icon, label, onPress, style }: { icon: IconName; label: string; onPress: () => void; style?: StyleProp<ViewStyle> }) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress} style={({ pressed }) => [st.icon, pressed && st.pressed, style]}>
      <MaterialCommunityIcons name={icon} size={24} color={C.text} />
    </Pressable>
  );
}
export function Button({ title, onPress, main, icon, disabled, style }: { title: string; onPress: () => void; main?: boolean; icon?: IconName; disabled?: boolean; style?: StyleProp<ViewStyle> }) {
  const color = main ? C.ink : C.text;
  return (
    <Pressable accessibilityRole="button" accessibilityState={{ disabled }} disabled={disabled} onPress={onPress}
      style={({ pressed }) => [st.button, main && st.main, pressed && st.pressed, disabled && { opacity: 0.45 }, style]}>
      {icon && <MaterialCommunityIcons name={icon} size={20} color={color} />}
      <T bold color={color} style={{ textAlign: 'center', flexShrink: 1 }}>{title}</T>
    </Pressable>
  );
}
export function Header({ title, onBack, children }: { title: string; onBack: () => void; children?: ReactNode }) {
  const i = useSafeAreaInsets();
  return (
    <View style={[st.header, { paddingTop: i.top + 8, paddingLeft: i.left + 12, paddingRight: i.right + 12 }]}>
      <IconButton icon="chevron-left" label="Back" onPress={onBack} />
      <T size={20} bold lines={1} style={{ flex: 1 }}>{title}</T>
      {children}
    </View>
  );
}
export function Field({ label, ...p }: TextInputProps & { label: string }) {
  return (
    <View style={{ marginTop: 14 }}>
      <T size={14} color={C.soft} style={{ marginBottom: 5 }}>{label}</T>
      <TextInput accessibilityLabel={label} placeholderTextColor="#9b9888" {...p} style={st.input} />
    </View>
  );
}
export function Toggle({ title, detail, value, onChange }: { title: string; detail?: string; value: boolean; onChange: (v: boolean) => void }) {
  return (
    <View style={st.toggle}>
      <View style={{ flex: 1 }}>
        <T bold={!!detail}>{title}</T>
        {detail && <T size={14} color={C.soft}>{detail}</T>}
      </View>
      <Switch accessibilityLabel={title} value={value} onValueChange={onChange} trackColor={{ true: '#1f9d4d', false: '#77746a' }} thumbColor="#fff" />
    </View>
  );
}
export function Segment<K extends string>({ options, value, onChange }: { options: Record<K, string>; value: K; onChange: (k: K) => void }) {
  return (
    <View style={st.segment}>
      {(Object.keys(options) as K[]).map((k) => (
        <Pressable key={k} accessibilityRole="button" accessibilityState={{ selected: k === value }} onPress={() => onChange(k)} style={[st.part, k === value && { backgroundColor: C.yellow }]}>
          <T size={15} bold={k === value} color={k === value ? C.ink : C.text} style={{ textAlign: 'center' }}>{options[k]}</T>
        </Pressable>
      ))}
    </View>
  );
}
export function Chip({ title, on, onPress }: { title: string; on?: boolean; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="button" accessibilityState={{ selected: on }} onPress={onPress} style={[st.chip, on && { backgroundColor: C.yellow }]}>
      <T size={15} bold={on} color={on ? C.ink : C.text} lines={1}>{title}</T>
    </Pressable>
  );
}
export const Row = ({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) => <View style={[{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 14 }, style]}>{children}</View>;

const st = StyleSheet.create({
  icon: { width: 46, height: 46, borderRadius: 23, backgroundColor: C.chip, alignItems: 'center', justifyContent: 'center' },
  pressed: { opacity: 0.7 },
  button: { minHeight: 48, paddingHorizontal: 16, borderRadius: 12, borderWidth: 1, borderColor: C.edge, flexDirection: 'row', gap: 8, alignItems: 'center', justifyContent: 'center', flexGrow: 1 },
  main: { backgroundColor: C.yellow, borderColor: C.yellow },
  header: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingBottom: 8 },
  input: { minHeight: 48, borderWidth: 1, borderColor: C.edge, borderRadius: 10, backgroundColor: C.panel, color: '#fff', paddingHorizontal: 12, fontSize: 16 },
  toggle: { flexDirection: 'row', alignItems: 'center', gap: 14, minHeight: 52, paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: C.line },
  segment: { flexDirection: 'row', backgroundColor: C.chip, borderRadius: 12, padding: 3, marginTop: 8 },
  part: { flex: 1, minHeight: 44, borderRadius: 9, justifyContent: 'center', paddingHorizontal: 4 },
  chip: { minHeight: 44, borderRadius: 22, backgroundColor: C.chip, paddingHorizontal: 16, justifyContent: 'center', maxWidth: 240 },
});
