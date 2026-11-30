import {Container, Graphics} from 'pixi.js';
import type {SceneDefinition} from '../../core/stage';
import {drawArtist} from './artist';
import {studioCamera} from './floor';
import {forwardJumpPose, jumpPose} from './jump-motion';
import {bookbinderJumpSettings} from './jump-settings';
import {makeBench, workshop} from './workshop';

function createDrawing(root: Container) {
  workshop(root);
  // The bench stays in the shot as a scale reference and leaves the action clear.
  const furniture = new Container();
  furniture.x = -196;
  root.addChild(furniture);
  makeBench(furniture);

  const shadow = new Graphics();
  const person = new Graphics();
  root.addChild(shadow, person);
  person.scale.set(studioCamera.scale);
  return {shadow, person};
}

export const bookbinderJumpScene: SceneDefinition<ReturnType<typeof jumpPose>, ReturnType<typeof createDrawing>> = {
  settings: bookbinderJumpSettings,
  pose: jumpPose,
  createDrawing,
  draw({shadow, person}, {x, y, artist, feet, clearance}) {
    shadow.clear();
    for (const foot of [feet.far, feet.near]) {
      const x=foot.stationX+(foot.contactX-foot.stationX)*.66/(1+.16*foot.lift);
      shadow.ellipse(x, foot.groundY + 1.5, 27 + clearance * .12, 4 + clearance * .035)
        .fill({color: 0x514638, alpha: Math.max(.045,.19 - clearance * .0026)});
    }
    person.clear();
    person.position.set(x, y);
    drawArtist(person, artist);
  },
};

export const bookbinderForwardJumpScene = {...bookbinderJumpScene, pose: forwardJumpPose};
