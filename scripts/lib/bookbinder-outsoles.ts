import {drawArtist, type ArtistPose} from '../../src/examples/bookbinder/artist';

type Outline = {bottom: number; left: number; right: number; vertices: number[][]};
const emptyOutline = (): Outline => ({bottom: -Infinity, left: Infinity, right: -Infinity, vertices: []});
function extremum(start: number, control: number, end: number) {
  const u = (start-control) / (start-2*control+end);
  return u > 0 && u < 1 ? (1-u)**2 * start + 2*u*(1-u)*control + u*u*end : end;
}

export function drawnOutsoles(pose: ArtistPose) {
  const fills: Outline[] = [];
  let path = emptyOutline();
  let previous = [0,0];
  // Capture the same filled paths passed to Pixi. The leg is drawn far first,
  // with its trouser, outsole and upper boot as the first three fills.
  const graphics = new Proxy({} as Parameters<typeof drawArtist>[0], {
    get: (_, operation: string) => (...coordinates: number[]) => {
      if (operation.endsWith('To')) {
        const end = coordinates.slice(-2);
        if (operation === 'quadraticCurveTo') {
          const x = extremum(previous[0], coordinates[0], end[0]);
          const y = extremum(previous[1], coordinates[1], end[1]);
          path.bottom = Math.max(path.bottom, y);
          path.left = Math.min(path.left, x);
          path.right = Math.max(path.right, x);
        }
        path.left = Math.min(path.left, end[0]);
        path.right = Math.max(path.right, end[0]);
        path.bottom = Math.max(path.bottom, end[1]);
        path.vertices.push(end);
        previous = end;
      }
      if (operation === 'fill') fills.push(path);
      if (operation === 'fill' || operation === 'stroke') path = emptyOutline();
      return graphics;
    },
  });
  drawArtist(graphics, pose);
  return {far: fills[1], near: fills[4]};
}
