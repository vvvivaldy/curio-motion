import type {Recording} from '../../audio/timeline';

const path = 'audio/sfx/case-transfer/';
const grip: Recording = {id:'case-glove-grip',file:path+'glove-grip.wav',seconds:.125,attack:.006,bakedFades:true};
const load: Recording = {id:'case-glove-load',file:path+'glove-load.wav',seconds:.208,attack:.006,bakedFades:true};
const carry: Recording = {id:'case-glove-carry',file:path+'glove-carry.wav',seconds:.375,attack:0};
const placement: Recording = {id:'case-set-down',file:path+'metal-on-wood.wav',seconds:.208,attack:.006,bakedFades:true};
const room: Recording = {
  id:'case-room',file:'audio/sfx/material-study/mix-room-loop.wav',seconds:6,attack:0,
};

export const caseSounds={grip,load,carry,placement,room};
