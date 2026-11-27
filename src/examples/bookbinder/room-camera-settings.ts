import {bookbinderGripSettings} from './grip-settings';
import {bookbinderSettings} from './settings';
import {lensTrials} from './room-camera';

export const roomCameraSettings=bookbinderGripSettings;
export const lensTrialFrames=96;
export const roomLensTrialSettings={...roomCameraSettings,durationInFrames:lensTrialFrames*lensTrials.length} as const;
export const roomWalkSettings=bookbinderSettings;
