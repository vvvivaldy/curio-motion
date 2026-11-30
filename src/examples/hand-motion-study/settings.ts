import type {SceneSettings} from '../../core/stage';
export const handMotionStudySettings = {
  "width": 1080,
  "height": 600,
  "fps": 24,
  "durationInFrames": 264,
  "background": 16052456
} as const satisfies SceneSettings;

export const handStudyViews=[
  {title:'Спереди',yaw:0,elevation:-.11},
  {title:'Три четверти',yaw:.65,elevation:-.19},
  {title:'Сбоку',yaw:1.40,elevation:-.13},
] as const;
