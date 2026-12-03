import {Composition, registerRoot} from 'remotion';
import {scenes} from '../examples/scenes';
import {CueChoiceContext} from '../audio/track';
import {PreparedSpatialFiles} from '../audio/spatial-clip';
import {spatialPlan, type SpatialPlan} from '../audio/spatial';
import type {AudioCue} from '../audio/timeline';
import {effectiveCue, selectedCue, type SavedSoundChoice} from '../audio/choice';

type ExportCue = Omit<AudioCue, 'spatial'> & {plan?: SpatialPlan};
type SoundProps = {
  soundChoice?: SavedSoundChoice | null;
  collectAudio?: boolean;
  exportCues?: ExportCue[];
  spatialFiles?: Record<string,string>;
};

const compositions = Object.values(scenes).map(entry => {
  const Scene = entry.Component;
  const choices = 'soundChoices' in entry ? entry.soundChoices : null;
  const program = 'audioReview' in entry ? entry.audioReview : null;
  if (!choices && !program) return <Composition key={entry.id} id={entry.id} component={Scene} {...entry.settings}/>;
  const WithSound = ({soundChoice = null, spatialFiles = {}}:SoundProps) => {
    const cue = choices && selectedCue(choices, soundChoice, entry.id);
    return <PreparedSpatialFiles.Provider value={spatialFiles}><CueChoiceContext.Provider value={cue ? {cue,audition:null} : null}>
      <Scene/></CueChoiceContext.Provider></PreparedSpatialFiles.Provider>;
  };
  return <Composition key={entry.id} id={entry.id} component={WithSound} defaultProps={{soundChoice:null} as SoundProps}
    calculateMetadata={({props:input}) => {
      const props: SoundProps = input;
      if (props.soundChoice && !choices) throw new Error('Сохранённая подборка недоступна для '+entry.id);
      if (!props.collectAudio || !program) return {props};
      const chosen = choices && selectedCue(choices, props.soundChoice ?? null, entry.id);
      const exportCues = program.cues.map(base => {
        const cue = effectiveCue(base, chosen);
        const {spatial, ...data} = cue;
        return spatial ? {...data, plan:spatialPlan(cue,entry.settings.fps)} : data;
      });
      return {props:{...props, exportCues}};
    }} {...entry.settings}/>;
});
registerRoot(() => <>{compositions}</>);
