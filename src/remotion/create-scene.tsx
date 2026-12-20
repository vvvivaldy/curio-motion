import { createContext, useContext, useEffect, useMemo, useRef } from 'react';
import { AbsoluteFill, cancelRender, continueRender, delayRender, useCurrentFrame } from 'remotion';
import { createPixiStage, type SceneDefinition, type StageOptions } from '../core/stage';

/** Optional renderer selection also reaches sound wrappers and nested sequences. */
export const StageContext = createContext<StageOptions>({});

/** One bridge for any typed code scene. Remotion owns time, dimensions and export. */
export function createRemotionScene<Pose, Drawing>(scene: SceneDefinition<Pose, Drawing>) {
  const { settings } = scene;
  return function CodeScene() {
    const frame = useCurrentFrame();
    const {renderer,onReady} = useContext(StageContext);
    const host = useRef<HTMLDivElement>(null);
    const stage = useRef<ReturnType<typeof createPixiStage<Pose, Drawing>> | null>(null);
    const handle = useMemo(() => delayRender(`Pixi frame ${frame}`), [frame,renderer,onReady]);
    useEffect(() => {
      const pending = createPixiStage(host.current!, scene, {renderer,onReady});
      stage.current = pending;
      return () => { void pending.then(instance => instance.destroy()).catch(() => {}); };
    }, [renderer,onReady]);
    useEffect(() => {
      let current = true;
      void stage.current!.then(instance => {
        if (current) instance.draw(frame);
        continueRender(handle);
      }).catch(error => cancelRender(error));
      return () => { current = false; continueRender(handle); };
    }, [frame, handle,renderer,onReady]);
    return <AbsoluteFill style={{ backgroundColor: (settings.backgroundAlpha ?? 1)<1 ? 'transparent' : `#${settings.background.toString(16).padStart(6, '0')}` }}>
      <div ref={host} data-testid="code-scene" style={{ width: settings.width, height: settings.height }} />
    </AbsoluteFill>;
  };
}
