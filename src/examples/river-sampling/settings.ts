import type {SceneSettings} from '../../core/stage';

// The native 16:9 review frame matches the two detail controls at 390 px.
export const riverSamplingSettings = {
  width: 960, height: 540, fps: 24, durationInFrames: 144, background: 0xd9dcd0,
} as const satisfies SceneSettings;
