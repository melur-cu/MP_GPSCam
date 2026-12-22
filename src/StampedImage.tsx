import { Canvas, createPicture, Picture, Skia, type SkImage } from '@shopify/react-native-skia';
import { Image } from 'expo-image';
import { useEffect, useMemo, useState } from 'react';
import { View } from 'react-native';
import { loadImage, photoUri } from './photos';
import { drawStamp } from './stamp';
import type { Meta, Settings } from './types';

export function useLogo(name: string): SkImage | null {
  const [logo, setLogo] = useState<SkImage | null>(null);
  useEffect(() => {
    let live = true;
    if (!name) setLogo(null);
    else loadImage(photoUri(name)).then((i) => { if (live) setLogo(i); }).catch(() => { if (live) setLogo(null); });
    return () => { live = false; };
  }, [name]);
  return logo;
}

/** The live stamp, drawn by the same code that prints it into the saved file. */
export function StampOverlay({ w, h, meta, settings }: { w: number; h: number; meta: Meta; settings: Settings }) {
  const logo = useLogo(settings.logo);
  const picture = useMemo(() => createPicture((c) => drawStamp(Skia, c, w, h, meta, settings, { logo })), [w, h, meta, settings, logo]);
  return (
    <Canvas pointerEvents="none" style={{ position: 'absolute', left: 0, top: 0, width: w, height: h }}>
      <Picture picture={picture} />
    </Canvas>
  );
}

/** A clean picture with the stamp laid over it, fitted inside maxW × maxH. */
export function StampedImage({ uri, w, h, maxW, maxH, meta, settings }: { uri: string; w: number; h: number; maxW: number; maxH: number; meta: Meta; settings: Settings }) {
  const k = Math.min(maxW / w, maxH / h);
  const W = Math.round(w * k);
  const H = Math.round(h * k);
  return (
    <View style={{ width: W, height: H, borderRadius: 10, overflow: 'hidden', alignSelf: 'center' }}>
      <Image source={{ uri }} style={{ width: W, height: H }} accessibilityLabel="Photo preview with stamp" />
      <StampOverlay w={W} h={H} meta={meta} settings={settings} />
    </View>
  );
}
