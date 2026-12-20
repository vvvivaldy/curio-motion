import type {Recording} from '../../audio/timeline';

export const strikes = [0,12,24,36,48,60,71] as const;
export const bells = [
  ['sol',.07], ['la',.11], ['do',.09], ['re',.004], ['mi',.09], ['sol-high',.07], ['la-high',.11],
] as const;
export const samples = bells.map(([id,attack],index):Recording=>({
  id, file:'audio/sfx/chime-bench/'+id+'.wav', seconds:index===3 ? .25 : .12, attack,
}));

export function chimePose(frame:number) {
  const next = strikes.findIndex(n=>n>frame);
  const key = next<0 ? strikes.length-1 : next-1;
  const age = frame-strikes[key];
  const flight = next<0 ? 0 : strikes[next]-strikes[key];
  const progress = flight===0 ? 0 : age/flight;
  // Equal gravity on each flight. The shorter last interval has a lower apex.
  const lift = 2.9 * age * (flight-age);
  return {frame, key, age, hit:age===0, x:150+110*(key+progress), y:242-lift, lift};
}
