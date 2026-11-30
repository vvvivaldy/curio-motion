import type {SceneSettings} from '../../core/stage';
import {amberRobotSettings} from '../amber-robot/settings';

export const amberRobot25dSettings = {
  ...amberRobotSettings,
  background: 0xeadcc0,
} as const satisfies SceneSettings;
