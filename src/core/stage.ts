import {Application, RendererType, VERSION, type Container} from 'pixi.js';
import {evaluateFrame, evaluateFramePose, validateTimeline, type FrameContext, type Timeline} from './time';

export interface SceneSettings extends Timeline {
  readonly width: number;
  readonly height: number;
  readonly background: number;
  /** Opacity of the clear color. Use zero for transparent overlays. */
  readonly backgroundAlpha?: number;
}

export type RendererMode = 'webgl' | 'canvas';
export function rendererMode(name: unknown): RendererMode {
  if (name==='webgl' || name==='canvas') return name;
  throw new RangeError('Expected renderer webgl or canvas, received '+String(name));
}
export interface RendererInfo {
  readonly requested: RendererMode;
  readonly actual: RendererMode;
  readonly context: string;
  readonly pixi: string;
  readonly browser: string;
  readonly devicePixelRatio: number;
}
export interface StageOptions {
  readonly renderer?: RendererMode;
  readonly onReady?: (info: RendererInfo) => void;
}

/** The example supplies its pose, display objects and drawing order. */
export interface SceneDefinition<Pose, Drawing> {
  readonly settings: SceneSettings;
  readonly pose: (time: number) => Pose;
  /** Experimental opt-in. Legacy pose functions still receive precisely one argument. */
  readonly poseAtFrame?: (context: FrameContext) => Pose;
  /** Defaults to WebGL. A caller can explicitly override the scene for a comparison. */
  readonly renderer?: RendererMode;
  /** Describe custom shaders or other effects that cannot be expressed on Canvas. */
  readonly requiresWebGL?: readonly string[];
  readonly createDrawing: (root: Container) => Drawing;
  /** Optional, once after creation and before the first frame. Never replaces pose evaluation. */
  readonly prepareRenderer?: (drawing: Drawing, info: RendererInfo) => void;
  readonly draw: (drawing: Drawing, pose: Pose, context: FrameContext) => void;
}

// Pixi may warn and skip a filter or silently draw the opposite mask. A scene
// can also add effects in draw(), so validate its live tree before rendering.
function checkCanvas(node: Container) {
  if (node.mask && node._maskOptions?.inverse) throw Error('Canvas cannot render an inverse mask. Use WebGL.');
  for (const filter of node.filters ?? []) {
    if (!filter.enabled) continue;
    const candidate = filter as {getCanvasFilterString?: () => string | null};
    if (typeof candidate.getCanvasFilterString !== 'function' || candidate.getCanvasFilterString() === null) {
      throw Error(`Canvas cannot render filter ${filter.constructor.name}. Use WebGL.`);
    }
  }
  for (const child of node.children) checkCanvas(child);
}

/** A stopped Pixi stage. Remotion or the caller supplies each integer frame. */
export async function createPixiStage<Pose, Drawing>(host: HTMLElement, scene: SceneDefinition<Pose, Drawing>,
  options: StageOptions = {}) {
  const settings = { ...scene.settings };
  validateTimeline(settings);
  for (const size of [settings.width, settings.height]) {
    if (!Number.isSafeInteger(size) || size <= 0) throw new RangeError('Canvas dimensions must be positive safe integers');
  }
  const backgroundAlpha = settings.backgroundAlpha ?? 1;
  if (!Number.isFinite(backgroundAlpha) || backgroundAlpha<0 || backgroundAlpha>1) {
    throw new RangeError('Expected backgroundAlpha in [0, 1]');
  }
  const requested = rendererMode(options.renderer ?? scene.renderer ?? 'webgl');
  if (requested==='canvas' && scene.requiresWebGL?.length) {
    throw Error('Canvas cannot render '+scene.requiresWebGL.join(', ')+'. Use WebGL.');
  }
  // Timeline scrubbing and screenshot export both read back the same surface.
  // Request the readback path before Pixi creates its first Canvas context.
  // Chromium can otherwise switch rasterizers after several captured frames.
  const canvas = requested==='canvas' ? host.ownerDocument.createElement('canvas') : undefined;
  if (canvas && !canvas.getContext('2d',{willReadFrequently:true})) {
    throw Error('Cannot initialize the Canvas 2D context');
  }
  const app = new Application();
  // A one-element preference list prevents Pixi from silently changing the backend.
  try {
    await app.init({width: settings.width, height: settings.height, resolution: 1, antialias: true,
      autoStart: false, ...(canvas ? {canvas} : {}), background: settings.background, backgroundAlpha, preference: [requested], preserveDrawingBuffer: true});
  } catch (error) {
    throw new Error('Cannot initialize Pixi renderer '+requested+': '+String(error), {cause:error});
  }
  app.stop();
  let drawing: Drawing;
  let info: RendererInfo;
  try {
    const renderer=app.renderer;
    const actual=renderer.type===RendererType.WEBGL?'webgl':renderer.type===RendererType.CANVAS?'canvas':undefined;
    if (actual!==requested) throw Error(`Requested ${requested}, Pixi created renderer type ${renderer.type}`);
    const view=host.ownerDocument.defaultView!;
    info={requested,actual,context:'gl' in renderer ? String(renderer.gl.getParameter(renderer.gl.VERSION)) : 'Canvas 2D',
      browser:view.navigator.userAgent,devicePixelRatio:view.devicePixelRatio,pixi:VERSION};
    app.canvas.style.width = '100%';
    app.canvas.style.height = '100%';
    app.canvas.style.display = 'block';
    host.append(app.canvas);
    drawing = scene.createDrawing(app.stage);
    scene.prepareRenderer?.(drawing,info);
    if (actual==='canvas') checkCanvas(app.stage);
    host.dataset.curioRenderer=actual;
    options.onReady?.(info);
  } catch (error) {
    app.destroy(true, {children:true});
    throw error;
  }
  return {
    info,
    draw(frame: number) {
      const sample = scene.poseAtFrame
        ? evaluateFramePose(settings, scene.poseAtFrame, frame)
        : evaluateFrame(settings, scene.pose, frame);
      scene.draw(drawing, sample.pose, sample);
      if (info.actual==='canvas') checkCanvas(app.stage);
      app.render();
      host.dataset.frame = String(frame);
      return sample.pose;
    },
    destroy() {
      app.destroy(true, {children:true});
      if (!host.querySelector('canvas')) {
        delete host.dataset.curioRenderer;
        delete host.dataset.frame;
      }
    },
  };
}
