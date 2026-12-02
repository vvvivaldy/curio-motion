import {windowGustSettings} from '../window-gust/settings';

export const outdoorFrames = 165;
export const spaceCutSettings = {
  ...windowGustSettings, durationInFrames: windowGustSettings.durationInFrames + outdoorFrames,
};
