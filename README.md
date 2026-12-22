![MP_GPSCam](docs/wordmark.png)

A GPS camera for iPhone and Android. Each photo is stamped with its address, coordinates, altitude, time and a note, and the same location is written inside the file.

## Status

Version 1.1.0, in testing. Type checks and tests pass, and the code bundles for both platforms. Before relying on it, test the camera, GPS, sharing and saving on real devices (see the checklist below).

## Features

- Live camera with the stamp shown before you shoot, vertical or horizontal
- Live GPS with accuracy, and the address when the phone is online
- Upload one or several photos; place and time are read from each file
- Three stamps (Card, Strip, Plain) in three sizes. Drag the stamp anywhere on the picture
- A floating Info checklist on the viewfinder to choose what is printed
- Street map on the Card stamp, from OpenStreetMap
- Shutter sound: Click, Soft, Beep or off
- Projects, PDF report, company logo and share screen, each with its own switch
- Sharing with or without location
- Photo list export (CSV)

A position older than 45 seconds is never used. Without a position the stamp says "Location not recorded". Typed and simulated locations are labelled on the stamp.

## Run it

You need Node 22 or later.

```sh
npm install
npx expo run:android   # needs Android Studio
npx expo run:ios       # needs a Mac with Xcode
```

## Build the Android app

Raise `version` in `app.json` and update `docs/release-notes.md`. Then, on GitHub: Actions → Build APK → Run workflow. Each version gets its own page under Releases, with its APK. It is signed with a public test key, so it is for testing, not for Google Play.

For an iPhone, open the project on a Mac and run `npx expo run:ios --device`. For TestFlight or the App Store, join the Apple Developer Program and run `npx eas-cli build --platform ios`.

## Test on a real phone

1. Refuse camera and location, then allow them.
2. Take photos held vertically and in both horizontal directions. Check the saved photo is upright and matches the preview.
3. Turn on flight mode, take a photo, and check the stamp.
4. Upload a photo that has a location and one that does not.
5. Share a copy without location and check its details in the phone's gallery.
6. Make a PDF with several photos.

## Known limits

- Android's photo picker can remove the location from photos it hands to apps. The app then asks you to add one.
- Compass direction is off by default. It is approximate and can be wrong when the phone is held sideways.
- The street map needs internet the first time in each area. Offline, the stamp shows a coordinate grid.
- Maps come from OpenStreetMap's free servers, which suit light use and give no guarantee. Before a wide launch, change `SERVER` in `src/map.ts` to a paid map provider and update the credit.
- Some countries require a camera sound, so phones sold there may always play their own.
- Photos have no cloud backup of their own. On Android the app is left out of Google backup. On iPhone they are part of the owner's iCloud or computer backup, if that is on.

## Security notes

- The stamp is not proof. Anyone can edit a picture or its file details, set the phone's clock, or fake a position. Only Android reports simulated locations to the app.
- Photos are protected by the phone's own lock and encryption. The app has no separate password.
- The app has no server, account, analytics or keys. It contacts two outside services: the phone's own address lookup, and OpenStreetMap for the map of the photo's area. The map can be switched off.
- Working copies made for sharing are deleted the next time the app starts.
- Sign store builds with your own private key, and never commit it.
- `package.json` overrides two build tools (`plist`, `minimatch`) with patched versions. Remove the overrides once Expo ships them, and run `npm audit` before each release.

## Project layout

| Path | What it holds |
|---|---|
| `src/stamp.ts` | Draws the stamp, for both the preview and the saved file |
| `src/exif.ts` | Reads and writes location inside JPEG files |
| `src/photos.ts` | Saving, uploading and sharing copies |
| `src/useGps.ts` | Live position, accuracy, address and compass |
| `src/map.ts` | Downloads, keeps and clears the street map |
| `src/sound.ts` | Shutter sounds (made for this app) |
| `src/screens/` | One file per screen |
| `prototype/` | The earlier web prototype |
| `docs/` | Logo files |

## Logo

The mark was drawn for this app: a folded map forming an M, with a location pin whose centre is a camera lens. The wordmark uses the Overpass typeface (SIL Open Font License). Do a trademark search for the name and logo before a public launch.
