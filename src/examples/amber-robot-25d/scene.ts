import {Container, Graphics} from 'pixi.js';
import {perspectiveScale, projectPerspective} from '../../core/perspective';
import {localPoint, type Vec3} from '../../core/spatial';
import type {SceneDefinition} from '../../core/stage';
import {tween} from '../../core/time';
import {drawRobot} from '../amber-robot/illustration';
import {canAnchors} from '../amber-robot/model';
import {wateringSpout} from '../robot-drop-study/layout';
import {pours, waterAt, waterRelease, wateringRobot} from '../robot-drop-study/motion';
import {paintWater} from '../robot-drop-study/water-illustration';
import {paintAmberGarden} from './environment';
import {paintAmberFurniture} from './furniture';
import {actionDepth, amberGardenCamera, centre, onActionPlane} from './layout';
import {amberRobot25dSettings} from './settings';

const firstContact = waterRelease(pours[0], pours[0].start).contact;

export function amberRobot25dPose(time: number) {
  return {
    camera: amberGardenCamera(time),
    robot: wateringRobot(time),
    water: waterAt(time),
    wetness: tween(time, firstContact, firstContact + .55),
  };
}

interface Drawing {
  exterior: Graphics;
  room: Graphics;
  furniture: Graphics;
  action: Container;
  robot: Graphics;
  water: Graphics;
  rim: Graphics;
}

export const amberRobot25dScene: SceneDefinition<ReturnType<typeof amberRobot25dPose>, Drawing> = {
  settings: amberRobot25dSettings,
  pose: amberRobot25dPose,
  createDrawing(root) {
    const exterior = new Graphics(), room = new Graphics(), furniture = new Graphics(), rim = new Graphics();
    const action = new Container(), water = new Graphics(), robot = new Graphics();
    action.addChild(water, robot);
    root.addChild(exterior, room, furniture, action, rim);
    return {exterior, room, furniture, action, robot, water, rim};
  },
  draw({exterior, room, furniture, action, robot, water, rim}, pose) {
    const {camera} = pose;
    const p = (point: Vec3) => projectPerspective(point, camera, centre);
    const eye: Vec3 = [camera.x, camera.y, camera.z];
    paintAmberGarden(exterior, room, p, eye);
    const canBase = onActionPlane(localPoint(canAnchors.base, pose.robot.can));
    paintAmberFurniture(furniture, rim, p, eye, pose.wetness, canBase);
    // Every point on Z=0 has the same perspective scale. Both drawings use the
    // original 1.x coordinates and share the world plane with the work surfaces.
    action.position.set(...p(onActionPlane([0, 0])));
    action.scale.set(perspectiveScale(actionDepth, camera));
    paintWater(water, pose.water);
    drawRobot(robot, pose.robot, wateringSpout);
  },
};
