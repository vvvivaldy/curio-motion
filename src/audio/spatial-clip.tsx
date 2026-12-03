import {createContext, useContext, useLayoutEffect, useMemo, useState, type ReactNode} from 'react';
import {flushSync} from 'react-dom';
import {staticFile, useBufferState, useDelayRender, useRemotionEnvironment, useVideoConfig} from 'remotion';
import type {AudioCue} from './timeline';
import {renderSpatialWave, spatialPlan, type SpatialPlan} from './spatial';

export const PreparedSpatialFiles = createContext<Readonly<Record<string, string>>>({});

function asDataUrl(blob: Blob): Promise<string> {
  const reader = new FileReader();
  return new Promise((resolve, reject) => {
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(blob);
  });
}

function LiveSpatialClip({cue, children}: {cue:AudioCue; children:(url:string)=>ReactNode}) {
  const {fps} = useVideoConfig();
  const {isRendering} = useRemotionEnvironment();
  const buffer = useBufferState();
  const {delayRender, continueRender} = useDelayRender();
  const key = useMemo(() => JSON.stringify(spatialPlan(cue,fps)), [cue, fps]);
  const [ready, setReady] = useState<{key:string; url:string} | null>(null);
  const [failure, setFailure] = useState<{key:string; error:Error} | null>(null);
  useLayoutEffect(() => {
    const controller = new AbortController();
    const waiting = isRendering ? undefined : buffer.delayPlayback();
    const handle = isRendering ? delayRender('Preparing spatial WAV') : undefined;
    let objectUrl: string | undefined, finished = false;
    const finish = () => {
      if (finished) return;
      finished = true; waiting?.unblock();
      if (handle !== undefined) continueRender(handle);
    };
    void (async () => {
      const current: SpatialPlan = JSON.parse(key);
      const response = await fetch(staticFile(current.file), {signal:controller.signal, cache:'no-cache'});
      if (!response.ok) throw Error('Cannot read ' + current.file + ' (' + response.status + ')');
      const bytes = new Uint8Array(await response.arrayBuffer());
      if (controller.signal.aborted) return;
      const blob = new Blob([renderSpatialWave(bytes,current)], {type:'audio/wav'});
      const url = isRendering ? await asDataUrl(blob) : (objectUrl = URL.createObjectURL(blob));
      if (!controller.signal.aborted) flushSync(() => setReady({key, url}));
    })().catch(error => {
      if (!controller.signal.aborted) setFailure({key, error:new Error('Spatial cue ' + cue.id + ': ' + String(error))});
    }).finally(finish);
    return () => { controller.abort(); finish(); if (objectUrl) URL.revokeObjectURL(objectUrl); };
  }, [key, cue.id, isRendering, buffer, delayRender, continueRender]);
  if (failure?.key === key) throw failure.error;
  return ready?.key === key ? children(ready.url) : null;
}

export function SpatialClip(props: {cue:AudioCue; children:(url:string)=>ReactNode}) {
  const files = useContext(PreparedSpatialFiles);
  const file = Object.hasOwn(files, props.cue.id) ? files[props.cue.id] : undefined;
  return file ? props.children(staticFile(file)) : <LiveSpatialClip {...props}/>;
}
