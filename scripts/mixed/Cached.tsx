import {Img,staticFile} from 'remotion';
import {type ShotProps} from './film';
import {imageName} from './timeline.mjs';

export function Cached({frame}:ShotProps) {
  return <Img data-frame={frame} src={staticFile('layer/'+imageName(frame))}
    style={{position:'absolute',inset:0,width:'100%',height:'100%'}}/>;
}
