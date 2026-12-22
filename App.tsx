import { StatusBar } from 'expo-status-bar';
import * as SplashScreen from 'expo-splash-screen';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { BackHandler, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { NavContext, type Nav, type Screen } from './src/nav';
import { StoreProvider, useStore } from './src/store';
import { CameraScreen } from './src/screens/Camera';
import { GalleryScreen } from './src/screens/Gallery';
import { LocationScreen } from './src/screens/Location';
import { PhotoScreen } from './src/screens/Photo';
import { ProjectScreen } from './src/screens/Project';
import { ReportScreen } from './src/screens/Report';
import { ReviewScreen } from './src/screens/Review';
import { SettingsScreen } from './src/screens/Settings';
import { ShareScreen } from './src/screens/Share';
import { StampScreen } from './src/screens/Stamp';
import { useGps } from './src/useGps';
import { C } from './src/ui';

SplashScreen.preventAutoHideAsync().catch(() => {});

export default function App() {
  return (
    <SafeAreaProvider style={{ backgroundColor: C.bg }}>
      <StoreProvider>
        <StatusBar style="light" />
        <Screens />
      </StoreProvider>
    </SafeAreaProvider>
  );
}

function Screens() {
  const { ready, settings } = useStore();
  const [stack, setStack] = useState<Screen[]>([{ name: 'camera' }]);
  const top = stack[stack.length - 1];
  const gps = useGps(ready, settings.fields.heading);
  const back = useCallback(() => setStack((s) => (s.length > 1 ? s.slice(0, -1) : s)), []);
  const nav = useMemo<Nav>(() => ({ push: (s) => setStack((a) => [...a, s]), back, replace: (s) => setStack((a) => [...a.slice(0, -1), s]) }), [back]);

  useEffect(() => { if (ready) SplashScreen.hideAsync().catch(() => {}); }, [ready]);
  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (stack.length < 2) return false;
      back();
      return true;
    });
    return () => sub.remove();
  }, [stack.length, back]);

  if (!ready) return <View style={{ flex: 1, backgroundColor: C.bg }} />;
  return (
    <NavContext.Provider value={nav}>
      <View style={{ flex: 1, backgroundColor: C.bg }}>
        {top.name === 'camera' && <CameraScreen gps={gps} />}
        {top.name === 'location' && <LocationScreen gps={gps} forPending={!!top.pending} />}
        {top.name === 'stamp' && <StampScreen />}
        {top.name === 'review' && <ReviewScreen />}
        {top.name === 'gallery' && <GalleryScreen />}
        {top.name === 'photo' && <PhotoScreen id={top.id} />}
        {top.name === 'share' && <ShareScreen id={top.id} />}
        {top.name === 'report' && <ReportScreen project={top.project} />}
        {top.name === 'settings' && <SettingsScreen />}
        {top.name === 'project' && <ProjectScreen />}
      </View>
    </NavContext.Provider>
  );
}
