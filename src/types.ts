export type StampStyle = 'card' | 'strip' | 'plain';
export type StampSize = 'small' | 'medium' | 'large';
export type SoundName = 'click' | 'soft' | 'beep';
export type FieldKey = 'place' | 'coords' | 'alt' | 'heading' | 'time' | 'note' | 'tile';

/** Everything known about one photo. `lat`/`lon` are null when no location was recorded. */
export interface Meta {
  lat: number | null;
  lon: number | null;
  alt: number | null;
  acc: number | null;
  heading: number | null;
  place: string;
  note: string;
  project: string;
  company: string;
  /** True when the logo switch was on at capture. */
  brand: boolean;
  time: number;
  /** True when `time` is when the photo was stamped, not when it was taken. */
  late: boolean;
  /** How the location was obtained, when it was not live GPS. */
  how: string;
  /** True on a copy made for sharing without its location. */
  hide?: boolean;
}

export interface Photo {
  id: string;
  /** File names inside the app's photo folder. The folder itself can move between app updates. */
  file: string;
  raw: string;
  w: number;
  h: number;
  meta: Meta;
}

export interface Settings {
  style: StampStyle;
  fields: Record<FieldKey, boolean>;
  dms: boolean;
  feet: boolean;
  grid: boolean;
  /** Where the stamp sits: 0 is left or top, 1 is right or bottom. */
  posX: number;
  posY: number;
  size: StampSize;
  /** Street map on the stamp, from OpenStreetMap. */
  mapOn: boolean;
  soundOn: boolean;
  sound: SoundName;
  note: string;
  projectsOn: boolean;
  reportOn: boolean;
  logoOn: boolean;
  shareOn: boolean;
  gpsInFile: boolean;
  saveToGallery: boolean;
  project: string;
  projects: string[];
  company: string;
  /** File name of the company logo, or empty. */
  logo: string;
}

export const defaults: Settings = {
  style: 'card',
  fields: { place: true, coords: true, alt: true, heading: false, time: true, note: true, tile: true },
  dms: false,
  feet: false,
  grid: false,
  posX: 0,
  posY: 1,
  size: 'medium',
  mapOn: true,
  soundOn: true,
  sound: 'click',
  note: '',
  projectsOn: true,
  reportOn: true,
  logoOn: true,
  shareOn: true,
  gpsInFile: true,
  saveToGallery: true,
  project: '',
  projects: [],
  company: '',
  logo: '',
};
