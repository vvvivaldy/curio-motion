import {perspectiveScale, projectPerspective} from '../core/perspective';
import {localPoint, type Point2, type Vec3} from '../core/spatial';
import {amberRobot25dPose} from '../examples/amber-robot-25d/scene';
import {actionDepth, benchSurface, centre, onActionPlane, soil} from '../examples/amber-robot-25d/layout';
import {canAnchors, gripperContact} from '../examples/amber-robot/model';
import {lip} from '../examples/robot-drop-study/layout';

export function amberReviewAt(time: number) {
  const {camera, robot, water} = amberRobot25dPose(time);
  const project = (point: Vec3) => projectPerspective(point, camera, centre);
  const origin = project(onActionPlane([0, 0]));
  const scale = perspectiveScale(actionDepth, camera);
  const inScene = ([x, y]: Point2): Point2 => [origin[0] + x * scale, origin[1] + y * scale];
  const base = onActionPlane(localPoint(canAnchors.base, robot.can));
  const handle = inScene(localPoint(canAnchors.grip, robot.can));
  const hand = inScene(localPoint(gripperContact, robot.arms[1].frame));
  const nozzle = inScene(localPoint(lip, robot.can));
  return {camera,water,inScene,project,base,handle,hand,nozzle,measurements:{
    grip:Math.hypot(handle[0]-hand[0],handle[1]-hand[1]),
    benchGap:base[1]-benchSurface.y,
    nozzle,
    impact:water.some(pour=>pour.impact && pour.impact.power>0),
    inFlight:water.some(pour=>pour.stream.length>0),
  }};
}

export function drawAmberOverlay(g: CanvasRenderingContext2D, time: number, fps: number, trace: boolean) {
  const {water,inScene,project,base,handle,hand,nozzle}=amberReviewAt(time);
  const {left, right, y, near, far} = benchSurface;
  const bench = ([[left,y,near],[right,y,near],[right,y,far],[left,y,far],[left,y,near]] as Vec3[]).map(project);
  const soilEdge = Array.from({length: 49}, (_, index) => {
    const angle = index * Math.PI / 24;
    return project([soil.x + Math.cos(angle) * soil.radiusX, soil.y, soil.z + Math.sin(angle) * soil.radiusZ]);
  });

  function line(points: readonly Point2[], color: string, dashed = false) {
    if (points.length < 2) return;
    g.save();
    g.setLineDash(dashed ? [6, 4] : []);
    g.beginPath();
    g.moveTo(...points[0]);
    points.slice(1).forEach(point => g.lineTo(...point));
    g.strokeStyle = '#fff';
    g.lineWidth = 4;
    g.stroke();
    g.strokeStyle = color;
    g.lineWidth = 2;
    g.stroke();
    g.restore();
  }

  function pin(point: Point2, label: string, color: string, dx: number, dy: number) {
    const [x,y] = point;
    const labelWidth = g.measureText(label).width + 12;
    const labelX = Math.max(6, Math.min(g.canvas.width - labelWidth - 6, x + dx));
    const labelY = Math.max(6, Math.min(g.canvas.height - 26, y + dy));
    line([point, [dx < 0 ? labelX + labelWidth : labelX, labelY + 10]], color);
    g.beginPath();
    g.arc(x, y, 4, 0, 2 * Math.PI);
    g.fillStyle = color;
    g.fill();
    g.strokeStyle = '#fff';
    g.lineWidth = 1.5;
    g.stroke();
    g.fillStyle = '#fffdf6';
    g.fillRect(labelX, labelY, labelWidth, 20);
    g.fillStyle = color;
    g.fillText(label, labelX + 6, labelY + 15);
  }

  g.font = '600 14px system-ui';
  const brown = '#80461c', blue = '#135779', green = '#286242', red = '#91334b';
  line(bench, brown, true);
  line(soilEdge, green, true);
  pin(bench[0], 'Верх скамьи', brown, -125, 35);
  pin(project(base), 'Дно лейки', brown, -125, 18);
  pin(handle, 'Ручка', red, -120, -48);
  pin(hand, 'Хват', red, -100, -15);
  if(trace) {
    const points=Array.from({length:13},(_,i)=>amberReviewAt(Math.max(0,time-(12-i)/fps)).nozzle);
    line(points,blue,true);
  }
  pin(nozzle, 'Носик', blue, 24, -26);
  for (const {stream, impact} of water) {
    line(stream.map(sample => inScene(sample.point)), blue);
    if (impact && impact.power > 0) pin(inScene(impact.point), 'Попадание в грунт', green, 28, 28);
  }
}
