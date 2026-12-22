import { Canvas, createPicture, Picture, Skia, type SkImage } from '@shopify/react-native-skia';
import { Image } from 'expo-image';
import { useEffect, useMemo, useRef, useState } from 'react';
import { PanResponder, View } from 'react-native';
import { useMap } from './map';
import { loadImage, photoUri } from './photos';
import { drawStamp, type Box } from './stamp';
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

interface OverlayProps { w: number; h: number; meta: Meta; settings: Settings; /** Lets the person drag the stamp. Called with the new place when they let go. */ onMove?: (posX: number, posY: number) => void }

/** The live stamp, drawn by the same code that prints it into the saved file. */
export function StampOverlay({ w, h, meta, settings, onMove }: OverlayProps) {
  const logo = useLogo(settings.logo);
  const map = useMap(meta, settings);
  const [drag, setDrag] = useState<{ posX: number; posY: number } | null>(null);
  const look = useMemo(() => (drag ? { ...settings, ...drag } : settings), [settings, drag]);
  const [picture, box] = useMemo(() => {
    let b: Box | null = null;
    const p = createPicture((c) => { b = drawStamp(Skia, c, w, h, meta, look, { logo, map }); });
    return [p, b as Box | null];
  }, [w, h, meta, look, logo, map]);

  const now = useRef({ box, look, onMove });
  now.current = { box, look, onMove };
  const from = useRef({ box: null as Box | null, posX: 0, posY: 0 });
  const pan = useMemo(() => {
    const at = (dx: number, dy: number) => {
      const { box: b, posX, posY } = from.current;
      const part = (p: number, d: number, room: number) => (room > 1 ? Math.max(0, Math.min(1, p + d / room)) : p);
      return { posX: part(posX, dx, b?.roomX ?? 0), posY: part(posY, dy, b?.roomY ?? 0) };
    };
    return PanResponder.create({
      onStartShouldSetPanResponder: (e) => {
        const b = now.current.box;
        const { locationX: x, locationY: y } = e.nativeEvent;
        return !!now.current.onMove && !!b && x > b.x - 12 && x < b.x + b.w + 12 && y > b.y - 12 && y < b.y + b.h + 12;
      },
      onPanResponderTerminationRequest: () => false,
      onPanResponderGrant: () => { from.current = { box: now.current.box, posX: now.current.look.posX, posY: now.current.look.posY }; },
      onPanResponderMove: (_, g) => setDrag(at(g.dx, g.dy)),
      onPanResponderRelease: (_, g) => { const p = at(g.dx, g.dy); if (g.dx || g.dy) now.current.onMove?.(p.posX, p.posY); setDrag(null); },
      onPanResponderTerminate: () => setDrag(null),
    });
  }, []);

  return (
    <View {...(onMove ? pan.panHandlers : {})} pointerEvents={onMove ? 'auto' : 'none'} style={{ position: 'absolute', left: 0, top: 0, width: w, height: h }}>
      <Canvas pointerEvents="none" style={{ width: w, height: h }}>
        <Picture picture={picture} />
      </Canvas>
      {drag && box && <View pointerEvents="none" style={{ position: 'absolute', left: box.x - 3, top: box.y - 3, width: box.w + 6, height: box.h + 6, borderWidth: 2, borderColor: '#ffd400', borderRadius: 10 }} />}
    </View>
  );
}

/** A clean picture with the stamp laid over it, fitted inside maxW × maxH. */
export function StampedImage({ uri, w, h, maxW, maxH, meta, settings, onMove }: { uri: string; w: number; h: number; maxW: number; maxH: number } & Pick<OverlayProps, 'meta' | 'settings' | 'onMove'>) {
  const k = Math.min(maxW / w, maxH / h);
  const W = Math.round(w * k);
  const H = Math.round(h * k);
  return (
    <View style={{ width: W, height: H, borderRadius: 10, overflow: 'hidden', alignSelf: 'center' }}>
      <Image source={{ uri }} style={{ width: W, height: H }} accessibilityLabel="Photo preview with stamp" />
      <StampOverlay w={W} h={H} meta={meta} settings={settings} onMove={onMove} />
    </View>
  );
}
