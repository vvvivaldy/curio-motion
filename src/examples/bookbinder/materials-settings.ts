import {bookbinderGripSettings} from './grip-settings';

export const bookbinderMaterialsSettings = {
  ...bookbinderGripSettings,
  durationInFrames: 2 * bookbinderGripSettings.durationInFrames,
} as const;
