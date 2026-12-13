import type {AudioCue,CueChoices} from './timeline';

/** A replacement keeps the action's position unless its take has its own listener. */
export function effectiveCue(base:AudioCue,choice?:AudioCue|null):AudioCue{
 if(!choice||choice.id!==base.id)return base;
 return base.spatial&&!choice.spatial?{...choice,spatial:base.spatial}:choice;
}

type Take={event:string;file:string};
export type SavedSoundChoice=
 | ({version:1;composition:string}&Take)
 | {version:2;composition:string;events:Take[];music:boolean};
export type TakeList=CueChoices|readonly CueChoices[];
export type SelectedMix={cues:readonly AudioCue[];music:boolean};
export const takeGroups=(choices:TakeList):readonly CueChoices[]=>'original' in choices?[choices]:choices;

/** Reject a stale mix as a whole, including an event deleted in a later revision.
 * Filenames identify existing takes. They never become a caller-provided source. */
export function selectedMix(choices:TakeList,record:SavedSoundChoice|null,composition:string):SelectedMix{
 const groups=takeGroups(choices);
 const cues=groups.map(group=>group.original);
 const byEvent=new Map(cues.map((cue,i)=>[cue.id,i]));
 if(groups.length!==byEvent.size)throw Error('Повтор действия в подборке.');
 if(!record)return {cues,music:true};
 if(record.composition!==composition||![1,2].includes(record.version))throw Error('Проверьте версию и композицию файла звука.');
 const entries=record.version===1?[record]:record.events;
 if(!Array.isArray(entries)||(record.version===2&&typeof record.music!=='boolean'))throw Error('Повреждён файл микса.');
 const used=new Set<string>();
 for(const entry of entries){
  const i=byEvent.get(entry?.event);
  if(i===undefined||used.has(entry.event))throw Error('Отсутствующее или повторное действие в миксе.');
  const group=groups[i];
  const option=group.options.find(item=>item.cue.file===entry.file&&item.cue.id===entry.event);
  if(!option)throw Error('Сохранённый вариант отсутствует в подборке «'+group.label+'».');
  cues[i]=option.cue;
  used.add(entry.event);
 }
 return {cues,music:record.version===1||record.music};
}
export function selectedCue(choices:CueChoices,record:SavedSoundChoice|null,composition:string){
 return selectedMix(choices,record,composition).cues[0];
}

/** Persist differences only, so restoring one event leaves its neighbours intact. */
export function mixRecord(choices:TakeList,mix:SelectedMix,composition:string):SavedSoundChoice|null{
 const groups=takeGroups(choices);
 const events=groups.flatMap(({original},i)=>mix.cues[i].file===original.file?[]:[{event:original.id,file:mix.cues[i].file}]);
 if(!events.length&&mix.music)return null;
 return {version:2,composition,events,music:mix.music};
}
export function mixedCue(base:AudioCue,mix?:SelectedMix|null){
 return effectiveCue(base,mix?.cues.find(cue=>cue.id===base.id));
}
