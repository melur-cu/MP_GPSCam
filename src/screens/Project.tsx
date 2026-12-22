import { useState } from 'react';
import { Alert, Pressable, View } from 'react-native';
import { useNav } from '../nav';
import { Page } from '../Page';
import { useStore } from '../store';
import { Button, C, Field, IconButton, Row, T } from '../ui';

export function ProjectScreen() {
  const nav = useNav();
  const { settings: s, set } = useStore();
  const [name, setName] = useState('');
  const add = () => {
    const n = name.trim();
    if (!n) return Alert.alert('Type a project name first');
    set({ project: n, projects: s.projects.includes(n) ? s.projects : [...s.projects, n] });
    nav.back();
  };
  return (
    <Page title="Project" onBack={nav.back}>
      <T color={C.soft}>New photos and uploads go into the chosen project.</T>
      <Field label="New project" value={name} onChangeText={setName} placeholder="Site, client or trip" maxLength={50} onSubmitEditing={add} />
      <Row style={{ marginBottom: 14 }}><Button main title="Add project" onPress={add} /></Row>
      {['', ...s.projects].map((n) => (
        <View key={n} style={{ flexDirection: 'row', alignItems: 'center', borderBottomWidth: 1, borderBottomColor: C.line, minHeight: 58 }}>
          <Pressable accessibilityRole="button" accessibilityState={{ selected: n === s.project }} onPress={() => { set({ project: n }); nav.back(); }} style={{ flex: 1, minHeight: 58, justifyContent: 'center' }}><T bold color={n === s.project ? C.yellow : C.text}>{n || 'No project'}</T></Pressable>
          {!!n && <IconButton icon="trash-can-outline" label={`Remove ${n}`} onPress={() => Alert.alert(`Remove ${n}?`, 'Its photos are kept.', [{ text: 'Cancel', style: 'cancel' }, { text: 'Remove', style: 'destructive', onPress: () => set({ projects: s.projects.filter((x) => x !== n), project: s.project === n ? '' : s.project }) }])} />}
        </View>
      ))}
    </Page>
  );
}
