import {compileSceneSound, type SceneSoundEvent} from '../../audio/scene-sound';
import {AudioTrack} from '../../audio/track';
import {defineAudioProgram, type Recording} from '../../audio/timeline';
import {createRemotionScene} from '../../remotion/create-scene';
import {impactFrames, stoneYardPose} from './motion';
import {stoneYardScene} from './scene';
import {stoneYardSettings} from './settings';

const path = 'audio/sfx/stone-yard/';
const previousStrikes: readonly Recording[] = [
  {id:'stone-strike-1',file:path+'strike-1.wav',seconds:.216,attack:.006,bakedFades:true},
  {id:'stone-strike-2',file:path+'strike-2.wav',seconds:.216,attack:.006,bakedFades:true},
];
const hardStrikes: readonly Recording[] = [
  {id:'stone-steel-1',file:path+'strike-steel-1.wav',seconds:.216,attack:.006,bakedFades:true},
  {id:'stone-steel-2',file:path+'strike-steel-2.wav',seconds:.216,attack:.006,bakedFades:true},
];
const chips: readonly Recording[] = [
  {id:'stone-chips-1',file:path+'chips-1.wav',seconds:.331,attack:0},
  {id:'stone-chips-2',file:path+'chips-2.wav',seconds:.331,attack:0},
];
const yard: Recording = {id:'stone-yard-air',file:'audio/sfx/yard-crane/yard-air.wav',seconds:11,attack:0};

const {fps,durationInFrames} = stoneYardSettings;

function firstChipLanding(impact: number, nextImpact: number) {
  const precedingLandings = stoneYardPose((impact - 1) / fps).chips.filter(chip => chip.landed).length;
  for (let frame = impact + 1; frame < nextImpact; frame++) {
    const landings = stoneYardPose(frame / fps).chips.filter(chip => chip.landed).length;
    if (landings > precedingLandings) return frame;
  }
  throw new Error('Stone yard swing has no chip landing after frame ' + impact);
}

function compileStrikes(strikes: readonly Recording[]) {
  const swings = impactFrames.flatMap((impact,index): SceneSoundEvent[] => {
    const scatter = firstChipLanding(impact,impactFrames[index + 1] ?? durationInFrames);
    return [
      {kind:'contact',id:'chisel-strike-'+(index+1),label:'Кувалда бьёт по зубилу',role:'contact',
        frame:impact,recording:strikes[index],gain:index === 0 ? .83 : .78},
      {kind:'span',id:'stone-scatter-'+(index+1),label:'Осколки осыпаются на камень',role:'motion',
        from:scatter,to:scatter+8,recording:chips[index],gain:index === 0 ? .63 : .58},
    ];
  });
  return compileSceneSound(stoneYardSettings, [
    {kind:'bed',id:'stone-yard-air',label:'Тихий воздух двора',recording:yard,gain:.81,fadeOut:3},
    ...swings,
  ]);
}

export const stoneYardAudio = defineAudioProgram(compileStrikes(hardStrikes).cues, {
  label:'A · предыдущие удары',cues:compileStrikes(previousStrikes).cues,
});

const Picture = createRemotionScene(stoneYardScene);
export function StoneYardSound() {
  return <><Picture/><AudioTrack {...stoneYardAudio}/></>;
}
