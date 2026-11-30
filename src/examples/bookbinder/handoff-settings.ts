import {bookbinderGripSettings} from './grip-settings';

export const bookbinderHandoffSettings={...bookbinderGripSettings,durationInFrames:204} as const;
export const bookbinderPressSettings={...bookbinderGripSettings,durationInFrames:120} as const;
