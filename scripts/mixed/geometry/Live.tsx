import {useLayoutEffect,useRef} from 'react';
import {cancelRender} from 'remotion';
import {type ShotProps} from '../film';
import {makeTop} from './top';

export function Live({frame,move}:ShotProps) {
  const canvas=useRef<HTMLCanvasElement>(null);
  const shot=useRef<ReturnType<typeof makeTop>>();
  useLayoutEffect(()=>{
    try{
      const top=makeTop(canvas.current!);
      shot.current=top;
      console.log('CURIO_GEOMETRY '+top.device);
      return ()=>{top.dispose();shot.current=undefined;};
    }catch(error){cancelRender(error);}
  },[]);
  // No fetch or ticker. Construction and rendering finish synchronously
  // in layout effects, before the browser can paint the selected frame.
  useLayoutEffect(()=>{
    try {
      if(!shot.current) throw Error('3D layer not initialized');
      shot.current.draw(frame,move);
      canvas.current!.dataset.frame=String(frame);
    }catch(error){cancelRender(error);}
  },[frame,move]);
  return <canvas ref={canvas} width={1280} height={720} style={{position:'absolute',inset:0}}/>;
}
