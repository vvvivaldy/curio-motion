import {clipAtContact,type AudioCue,type CueChoices,type Recording} from '../audio/timeline';

const lengths={curiosity:5,'last-light':18,dew:.375,glass:.375,pop:.375,pearl:.375,skip:.375,
 spark:.875,leaf:.5,strain:1.25,oak:.75,rush:.75};
export function prop(id:keyof typeof lengths):Recording{
 return {id,file:'audio/sfx/small-hours/'+id+'.wav',seconds:lengths[id],attack:0,bakedFades:true};
}

/** Alternative recordings keep the visible contact fixed, even with unequal attack offsets. */
export function takes(cues:readonly AudioCue[],fps:number,id:string,originalLabel:string,
 alternatives:readonly {label:string;detail:string;recording:Recording;gain?:number}[]):CueChoices{
 const original=cues.find(cue=>cue.id===id);
 if(!original)throw Error('Missing event '+id);
 const frame=original.from+(original.attackOffset??0);
 return {label:original.label??id,original,options:[
   {label:originalLabel,detail:'Исходный дубль',cue:original},
   ...alternatives.map(({label,detail,recording,gain})=>({label,detail,
    cue:{...clipAtContact({id,frame,gain:gain??original.gain},recording,fps),label:original.label,role:original.role}}))
 ]};
}
