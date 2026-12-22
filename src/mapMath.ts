export const ZOOM = 17;
/** Side of the finished map picture, in pixels. */
export const MAP_PX = 384;
const TILE = 256;

/** The map squares needed to centre a picture on a position, and where each one goes. */
export function mapTiles(lat: number, lon: number): { x: number; y: number; left: number; top: number }[] {
  const n = 2 ** ZOOM;
  const world = n * TILE;
  const r = (Math.max(-85.05, Math.min(85.05, lat)) * Math.PI) / 180;
  const x0 = ((lon + 180) / 360) * world - MAP_PX / 2;
  const y0 = ((1 - Math.log(Math.tan(r) + 1 / Math.cos(r)) / Math.PI) / 2) * world - MAP_PX / 2;
  const out = [];
  for (let y = Math.floor(y0 / TILE); y * TILE < y0 + MAP_PX; y++) {
    if (y < 0 || y >= n) continue;
    for (let x = Math.floor(x0 / TILE); x * TILE < x0 + MAP_PX; x++) out.push({ x: ((x % n) + n) % n, y, left: x * TILE - x0, top: y * TILE - y0 });
  }
  return out;
}
/** Positions within about 10 m share one picture, so GPS jitter does not redraw or refetch the map. */
export const mapKey = (lat: number, lon: number) => `${lat.toFixed(4)},${lon.toFixed(4)}`;
