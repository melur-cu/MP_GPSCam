import { createAudioPlayer, setAudioModeAsync, type AudioPlayer } from 'expo-audio';
import type { SoundName } from './types';

const FILES = { click: require('../assets/sounds/click.wav'), soft: require('../assets/sounds/soft.wav'), beep: require('../assets/sounds/beep.wav') };
const players: Partial<Record<SoundName, AudioPlayer>> = {};
let mode = false;

/** Loads a sound ahead of time so that it plays the moment the shutter is pressed. */
export function prepareSound(name: SoundName) {
  try {
    if (!mode) {
      mode = true;
      setAudioModeAsync({ playsInSilentMode: false, interruptionMode: 'mixWithOthers', allowsRecording: false, shouldPlayInBackground: false }).catch(() => {});
    }
    players[name] ??= createAudioPlayer(FILES[name]);
  } catch { /* a photo matters more than its sound */ }
}
export function playSound(name: SoundName) {
  prepareSound(name);
  const p = players[name];
  p?.seekTo(0).then(() => p.play()).catch(() => {});
}
