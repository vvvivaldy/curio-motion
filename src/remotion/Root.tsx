import {Composition, registerRoot} from 'remotion';
import type {RendererInfo,RendererMode} from '../core/stage';
import {StageContext} from './create-scene';
import {scenes} from '../examples/scenes';
import {CueChoiceContext} from '../audio/track';
import {PreparedSpatialFiles} from '../audio/spatial-clip';
import {spatialPlan, type SpatialPlan} from '../audio/spatial';
import type {AudioCue} from '../audio/timeline';
import {mixedCue, selectedMix, type SavedSoundChoice} from '../audio/choice';

type ExportCue = Omit<AudioCue, 'spatial'> & {plan?: SpatialPlan};
const report = (info:RendererInfo) => console.log('CURIO_RENDERER '+JSON.stringify(info));
type SoundProps = {
  renderer?: RendererMode;
  soundChoice?: SavedSoundChoice | null;
  collectAudio?: boolean;
  exportCues?: ExportCue[];
  masterDb?: number;
  spatialFiles?: Record<string,string>;
};

const compositions = Object.values(scenes).map(entry => {
  const Scene = entry.Component;
  const Picture = ({renderer}:SoundProps) =>
    <StageContext.Provider value={{renderer,onReady:report}}><Scene/></StageContext.Provider>;
  const choices = 'soundChoices' in entry ? entry.soundChoices : null;
  const program = 'audioReview' in entry ? entry.audioReview : null;
  if (!choices && !program) return <Composition key={entry.id} id={entry.id} component={Picture} {...entry.settings}/>;
  const WithSound = ({soundChoice = null, spatialFiles = {},renderer}:SoundProps) => {
    const cue = choices && selectedMix(choices, soundChoice, entry.id);
    return <PreparedSpatialFiles.Provider value={spatialFiles}><CueChoiceContext.Provider value={cue ? {...cue,audition:null} : null}>
      <Picture renderer={renderer}/></CueChoiceContext.Provider></PreparedSpatialFiles.Provider>;
  };
  return <Composition key={entry.id} id={entry.id} component={WithSound} defaultProps={{soundChoice:null} as SoundProps}
    calculateMetadata={({props:input}) => {
      const props: SoundProps = input;
      if (props.soundChoice && !choices) throw new Error('Сохранённая подборка недоступна для '+entry.id);
      if (!props.collectAudio || !program) return {props};
      const chosen = choices && selectedMix(choices, props.soundChoice ?? null, entry.id);
      const exportCues = program.cues.filter(cue=>!chosen||chosen.music||cue.role!=='music').map(base => {
        const cue = mixedCue(base, chosen);
        const {spatial, ...data} = cue;
        return spatial ? {...data, plan:spatialPlan(cue,entry.settings.fps)} : data;
      });
      const level = 'masterDb' in program ? {masterDb:program.masterDb} : {};
      return {props:{...props, exportCues, ...level}};
    }} {...entry.settings}/>;
});
registerRoot(() => <>{compositions}</>);
