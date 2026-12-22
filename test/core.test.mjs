import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readExif, validPosition, writeExif } from '../src/exif.ts';
import { caption, coords, csv, escapeHtml, facing, fileName, hideLocation, parseCoords, quality, timeLine } from '../src/format.ts';

import { MAP_PX, mapKey, mapTiles } from '../src/mapMath.ts';

const units = { dms: false, feet: false };
const jpeg = Uint8Array.from([0xff, 0xd8, 0xff, 0xda, 0, 2, 0xff, 0xd9]);
const meta = (p = {}) => ({ lat: -37.82761, lon: 122.48172, alt: 140.4, acc: 4.2, heading: 45, place: 'Pier', note: 'Check', project: 'Site A', company: '', brand: false, time: new Date(2026, 11, 22, 14, 5, 9).getTime(), late: false, how: '', ...p });

test('location written into a photo reads back', () => {
  const r = readExif(writeExif(jpeg, meta(), true));
  assert.ok(Math.abs(r.lat + 37.82761) < 1e-6 && Math.abs(r.lon - 122.48172) < 1e-6);
  assert.ok(Math.abs(r.alt - 140.4) < 1e-3 && r.heading === 45 && Math.abs(r.acc - 4.2) < 1e-3);
  assert.equal(r.time, meta().time);
});
test('below sea level keeps its sign', () => assert.equal(readExif(writeExif(jpeg, meta({ alt: -3 }), true)).alt, -3));
test('no location is written when switched off, hidden or missing', () => {
  for (const b of [writeExif(jpeg, meta(), false), writeExif(jpeg, hideLocation(meta()), true), writeExif(jpeg, meta({ lat: null, lon: null }), true)])
    assert.equal(readExif(b).lat, undefined);
});
test('a stamping time is not recorded as the time taken', () => assert.equal(readExif(writeExif(jpeg, meta({ late: true }), true)).time, undefined));
test('damaged and empty files are survived', () => {
  assert.deepEqual(readExif(new Uint8Array(0)), {});
  const cut = writeExif(jpeg, meta(), true).slice(0, 60);
  assert.doesNotThrow(() => readExif(cut));
  assert.equal(validPosition(0, 0), false);
});
test('hidden copies never name the place', () => {
  const t = caption(hideLocation(meta()), units);
  assert.ok(!/Pier|37\.|122\.|maps/.test(t) && t.includes('Site A'));
  assert.ok(fileName(hideLocation(meta())).startsWith('Photo_20261222_140509'));
});
test('coordinates', () => {
  assert.equal(coords(meta(), units), '37.82761° S, 122.48172° E');
  assert.equal(coords({ lat: 9.9999999, lon: -0.5 }, { dms: true, feet: false }), '10°00′00.0″ N  0°30′00.0″ W');
  assert.equal(coords({ lat: null, lon: null }, units), 'Location not recorded');
  assert.deepEqual(parseCoords(' 12.9716, 77.5946 '), { lat: 12.9716, lon: 77.5946 });
  for (const bad of ['', '91, 0', '12', 'a, b', '12, 181']) assert.equal(parseCoords(bad), null);
});
test('wording', () => {
  assert.equal(quality(meta(), units), 'Altitude 140 m, Accuracy ±4 m');
  assert.equal(quality(meta({ lat: null }), units), '');
  assert.equal(facing(359.6), 'Facing N (0°)');
  assert.ok(timeLine(meta({ late: true })).startsWith('Stamped 22 Dec 2026, 14:05:09 GMT'));
});
test('exports are safe to open', () => {
  for (const bad of ["-2+3+cmd|' /C calc'!A0", '@SUM(1)', ' =1+1', '+1'])
    assert.ok(csv([meta({ note: bad })]).includes(`"'${bad}"`), bad);
  assert.ok(csv([meta({ note: '=1+1' })]).includes(`"'=1+1"`));
  assert.ok(csv([meta()]).includes('"-37.82761"'));
  assert.equal(escapeHtml('<b>&'), '&#60;b&#62;&#38;');
});
test('map squares cover the whole picture', () => {
  for (const [lat, lon] of [[12.9763, 77.5929], [-33.86, 151.21], [0.0001, 179.9999], [89, -180]]) {
    const t = mapTiles(lat, lon);
    assert.ok(t.length >= 1 && t.length <= 9);
    assert.ok(t.every((q) => q.x >= 0 && q.x < 2 ** 17 && q.y >= 0 && q.y < 2 ** 17));
    if (Math.abs(lat) < 85) assert.ok(Math.min(...t.map((q) => q.left)) <= 0 && Math.max(...t.map((q) => q.left)) + 256 >= MAP_PX && Math.max(...t.map((q) => q.top)) + 256 >= MAP_PX);
  }
  assert.equal(mapKey(12.97631, 77.59291), mapKey(12.97634, 77.59293));
});
