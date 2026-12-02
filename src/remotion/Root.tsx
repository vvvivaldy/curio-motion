import {Composition, registerRoot} from 'remotion';
import {scenes} from '../examples/scenes';
import {CueChoiceContext} from '../audio/track';
import {selectedCue, type SavedSoundChoice} from '../audio/choice';

const compositions = Object.values(scenes).map(entry => {
  const Scene = entry.Component;
  if (!('soundChoices' in entry)) return <Composition key={entry.id} id={entry.id} component={Scene} {...entry.settings}/>;
  const WithChoice = ({soundChoice = null}: {soundChoice?: SavedSoundChoice | null}) => {
    const cue = selectedCue(entry.soundChoices, soundChoice, entry.id);
    return <CueChoiceContext.Provider value={{cue, audition:null}}><Scene/></CueChoiceContext.Provider>;
  };
  return <Composition key={entry.id} id={entry.id} component={WithChoice} defaultProps={{soundChoice:null}} {...entry.settings}/>;
});
registerRoot(() => <>{compositions}</>);
