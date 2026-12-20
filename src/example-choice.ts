import {rendererMode,type StageOptions} from './core/stage';
import {examples} from './examples/metadata';
export type ExampleKey = keyof typeof examples;
export function exampleChoice(search: string): ExampleKey {
  const key = new URLSearchParams(search).get('example') ?? 'pink-monkey';
  if (!Object.hasOwn(examples,key)) throw new RangeError(`Unknown example: ${key}`);
  return key as ExampleKey;
}

/** Share a local frame between the source viewer, the player and raw Pixi. */
export function previewFrame(search:string,duration:number,fallback=0){
  const value=new URLSearchParams(search).get('frame');
  return value!==null&&/^\d+$/.test(value)&&Number.isSafeInteger(Number(value)) ?
    Math.min(duration-1,Number(value)) : fallback;
}

export function previewRenderer(search:string):StageOptions {
  const mode=new URLSearchParams(search).get('renderer');
  return mode===null ? {} : {renderer:rendererMode(mode)};
}
