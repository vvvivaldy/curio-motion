import {bookbinderLongJumpSettings} from './long-jump-settings';

export const bookbinderJumpSettings = {
  width: 960, height: 540, fps: 24, durationInFrames: 88, background: 0xefeadc,
} as const;

export const bookbinderLandingStudySettings = {
  width: 1120, height: 540, fps: bookbinderJumpSettings.fps, durationInFrames: 114, background: 0xf4efe4,
} as const;

export const standingStudyFrames = 112;
export const bookbinderJumpStudySettings = {
  width: 1368, height: 520, fps: bookbinderJumpSettings.fps,
  durationInFrames: standingStudyFrames + bookbinderLongJumpSettings.durationInFrames, background: 0xf4efe4,
} as const;
