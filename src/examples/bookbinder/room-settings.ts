import {bookbinderGripSettings} from './grip-settings';
import {roomPlanCounts} from './room-perspective';

export const bookbinderRoomSettings = {...bookbinderGripSettings,durationInFrames:144} as const;
export const bookbinderRoomMatrixSettings = {
  ...bookbinderRoomSettings,
  durationInFrames:bookbinderRoomSettings.durationInFrames*roomPlanCounts.length,
} as const;
