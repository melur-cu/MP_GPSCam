import type { ReactNode } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Header } from './ui';

/** A titled, scrolling screen. With `picture`, the picture sits above the controls, or beside them when the phone is sideways. */
export function Page({ title, onBack, action, picture, children }: { title: string; onBack: () => void; action?: ReactNode; picture?: (maxW: number, maxH: number) => ReactNode; children: ReactNode }) {
  const i = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const wide = width > height;
  const inner = width - i.left - i.right - 32;
  const pad = { paddingLeft: i.left + 16, paddingRight: i.right + 16 };
  const beside = wide && picture;
  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <Header title={title} onBack={onBack}>{action}</Header>
      <View style={[{ flex: 1 }, beside ? { flexDirection: 'row', gap: 18, ...pad } : null]}>
        {beside && <View style={{ width: inner / 2 - 9, justifyContent: 'flex-start' }}>{picture(inner / 2 - 9, height - i.top - i.bottom - 76)}</View>}
        <ScrollView style={{ flex: 1 }} keyboardShouldPersistTaps="handled" contentContainerStyle={[{ paddingBottom: i.bottom + 28 }, !beside && pad]}>
          {!beside && picture?.(inner, height * 0.5)}
          {children}
        </ScrollView>
      </View>
    </KeyboardAvoidingView>
  );
}
