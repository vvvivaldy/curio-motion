import type {AudioCue, CueChoices} from './timeline';

/** A replacement takes the event's position unless the author supplied a different listener for that take. */
export function effectiveCue(base: AudioCue, choice?: AudioCue | null): AudioCue {
  if (!choice || choice.id !== base.id) return base;
  return base.spatial && !choice.spatial ? {...choice, spatial:base.spatial} : choice;
}

export type SavedSoundChoice = {version:1; composition:string; event:string; file:string};

export function selectedCue(choices: CueChoices, record: SavedSoundChoice | null, composition: string) {
  if (!record) return choices.original;
  const option = choices.options.find(item => item.cue.file === record.file);
  if (record.version !== 1 || record.composition !== composition || record.event !== choices.original.id || !option) {
    throw new Error('Сохранённый вариант отсутствует в подборке «' + choices.label + '».');
  }
  return option.cue;
}
