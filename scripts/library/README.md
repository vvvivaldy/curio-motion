# Curio Motion

Curio Motion 3.0.0 · ESM library for local installation. Node 22.12 or newer. Install the supplied tarball with npm. Keep the full source distribution for authoring tools, examples and export scripts.

```js
import {evaluateFrame} from 'curio-motion/time';
import {createTrajectory} from 'curio-motion/trajectory';

const path = createTrajectory([{time: 0, position: [0, 16]}, {time: 1, position: [64, 0]}]);
const frame = evaluateFrame({fps: 24, durationInFrames: 25}, path.sample, 12);
console.log(frame.pose.position); // [32, 8]
```

| Entry after `curio-motion` | Purpose | Additional installation |
| --- | --- | --- |
| root or `/math` | Pure time, geometry, motion and camera | None |
| `/time`, `/trajectory`, `/spatial`, `/contacts` | Focused math imports | None |
| `/diagnostics` | Frame, surface and readability checks | None |
| `/audio` | Cue timing, selection and listener calculations | None |
| `/pixi` | Browser stage and drawing helpers | pixi.js |
| `/remotion` | Code scene component | pixi.js, react, react-dom, remotion |
| `/audio/remotion` | Audio track and spatial preview | react, react-dom, remotion |

Check the exact optional peer versions in package.json. Install React types for TypeScript browser consumers. Use module resolution `NodeNext` or `Bundler`. Source-compatible aliases cover `/src/core/{time,spatial,contacts,stage}` and `/src/remotion/create-scene`. The existing 20-name 1.x source contract is retained. Other helpers are experimental. The full source includes the stability registry and migration guide.

Original code under MIT, see LICENSE. Peers retain their own terms. PixiJS and React are MIT. Remotion uses its separate Remotion License. Read the license shipped with the version you install. No peer implementations or artwork, sound or footage files are included.
