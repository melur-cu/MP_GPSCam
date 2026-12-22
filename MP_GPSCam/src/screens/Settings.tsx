import { Alert } from 'react-native';
import { useNav } from '../nav';
import { Page } from '../Page';
import { deleteLogo, pickLogo } from '../photos';
import { useStore } from '../store';
import { Button, Field, Row, Toggle } from '../ui';

export function SettingsScreen() {
  const nav = useNav();
  const { settings: s, set } = useStore();
  const changeLogo = async () => {
    try {
      const logo = await pickLogo();
      if (!logo) return;
      deleteLogo(s.logo);
      set({ logo });
    } catch { Alert.alert('That logo could not be opened', 'Try a PNG or JPEG picture.'); }
  };
  return (
    <Page title="Settings" onBack={nav.back}>
      <Toggle title="Projects" detail="Group photos by site or client and print the project name." value={s.projectsOn} onChange={(projectsOn) => set({ projectsOn })} />
      {s.projectsOn && <Row><Button title={s.project ? `Project: ${s.project}` : 'Choose a project'} onPress={() => nav.push({ name: 'project' })} /></Row>}
      <Toggle title="Logo and company" detail="Print your logo and company name on every new stamp." value={s.logoOn} onChange={(logoOn) => set({ logoOn })} />
      {s.logoOn && <>
        <Field label="Company name" value={s.company} onChangeText={(company) => set({ company })} maxLength={50} />
        <Row><Button title={s.logo ? 'Change logo' : 'Add logo'} onPress={changeLogo} />{!!s.logo && <Button title="Remove logo" onPress={() => { deleteLogo(s.logo); set({ logo: '' }); }} />}</Row>
      </>}
      <Toggle title="PDF report" detail="Turn chosen photos into a document with places, times and notes." value={s.reportOn} onChange={(reportOn) => set({ reportOn })} />
      <Toggle title="Share screen" detail="Send a copy with or without its location, plus a caption." value={s.shareOn} onChange={(shareOn) => set({ shareOn })} />
      <Toggle title="Copy to phone gallery" detail="Also save each new photo in your phone’s own gallery." value={s.saveToGallery} onChange={(saveToGallery) => set({ saveToGallery })} />
      <Toggle title="Location inside the file" detail="Lets mapping software read the photo." value={s.gpsInFile} onChange={(gpsInFile) => set({ gpsInFile })} />
      <Toggle title="Grid lines" detail="Help you keep the horizon level." value={s.grid} onChange={(grid) => set({ grid })} />
    </Page>
  );
}
