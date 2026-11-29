import {crate,legLengths,lighthousePose,pier} from './motion';
import {lighthouseRoundSettings as settings} from './settings';

const nearZero = (value:number) => Math.abs(value) < 1e-6;
const lengthFrom = (a:readonly number[],b:readonly number[]) => Math.hypot(...a.map((value,i)=>value-b[i]));

export function diagnoseFrames(frames:readonly number[]) {
  return frames.flatMap(frame => {
    const pose = lighthousePose(frame/settings.fps);
    const previous = lighthousePose(Math.max(0,frame-1)/settings.fps);
    const minHeights = pose.legs.map(leg=>Math.min(...leg.boot.profile.flat().map(p=>p[1])));
    const touching = pose.legs.filter(leg=>leg.foot.planted);
    const contactPass = touching.length > 0 && pose.legs.every((leg,i) => {
      const {foot,boot,hip,knee} = leg;
      const last = previous.legs[i].foot;
      const stationary = !foot.planted || !last.planted || (lengthFrom(foot.position,last.position) < 1e-6 &&
        nearZero(foot.heading-last.heading));
      const onBoards = boot.profile.flat().every(([x,,z])=>x>pier.left && x<pier.right && z>pier.near && z<pier.far);
      return stationary && onBoards && minHeights[i]>=-1e-6 && nearZero(minHeights[i]-foot.position[1]) &&
        nearZero(lengthFrom(hip,knee)-legLengths[0]) && nearZero(lengthFrom(knee,boot.ankle)-legLengths[1]);
    });
    const [x,,z] = pose.root;
    const outsideBox = x > crate.right+61 || z < crate.front-64 || z > crate.back+44;
    return [
      {relation:'board-support',frame,status:contactPass?'pass':'fail',message:
        `Стоп в опоре: ${touching.length}. Нижние вершины подошв от досок: ${minHeights.map(y=>y.toFixed(3)).join(', ')}.`},
      {relation:'crate-clearance',frame,status:outsideBox?'pass':'fail',message:
        `Корень фигуры X=${x.toFixed(1)}, Z=${z.toFixed(1)}. Порядок рисования: ${pose.far?'за ящиком':'перед ящиком'}.`},
    ];
  });
}
