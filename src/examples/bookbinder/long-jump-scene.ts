import {Container, Graphics} from 'pixi.js';
import type {SceneDefinition} from '../../core/stage';
import {clamp} from '../../core/time';
import {drawArtist} from './artist';
import {field, fieldProjection, longJumpFrames, longJumpPose} from './long-jump-motion';
import {bookbinderLongJumpSettings} from './long-jump-settings';

const {width, height, fps} = bookbinderLongJumpSettings;
const {scale, elevation} = fieldProjection;
const screenX = (x: number) => fieldProjection.x + x * scale;
const screenY = (depth: number) => fieldProjection.y + depth * elevation * scale;
const noise = (n: number) => ((n * 139 + 113) % 257) / 257;
const landingFeet = longJumpPose(longJumpFrames.lands / fps).feet;

function eventGround(root: Container) {
  const g = new Graphics();
  root.addChild(g);
  g.rect(0,0,width,height).fill(0xf1ebd9);
  g.rect(0,317,width,313).fill(0xbac2a3);
  g.rect(0,317,width,32).fill(0xc8cdb3);

  // Low, sunlit stands beyond the track. The figure remains the darkest
  // silhouette in the shot.
  g.poly([0,331, 0,223, 185,223, 218,244, 424,244, 457,284, 457,331]).fill(0xd1c2a7);
  for (const y of [245,270,295,320]) g.rect(0,y,y < 270 ? 410 : 457,4).fill(0xb8ab94);
  for (const [i,x,y] of [[1,45,242],[2,83,265],[3,105,265],[4,153,239],[5,248,290],[6,277,289],
    [7,316,263],[8,351,267],[9,402,289]]) {
    const color = [0x9c9c88,0xa99179,0xa1a58d][i % 3];
    g.ellipse(x,y-15,5.4,6.5).fill(color);
    g.roundRect(x-7,y-8,14,12,4).fill(color);
  }
  for (const [x, color] of [[498,0xb97059],[722,0xba9c5e],[1032,0x718579]]) {
    g.rect(x,180,2,153).fill(0xb0a38b);
    g.poly([x+2,183, x+35,189, x+2,200]).fill(color);
  }
  g.rect(0,344,width,23).fill(0xc2c9ab);
  g.rect(0,366,width,3).fill(0xa9b092);
  g.rect(0,370,width,22).fill(0xcdd1b7);

  const lanesTop = screenY(-66), lanesBottom = screenY(62);
  const trackEnd = screenX(field.sandEdge);
  g.rect(0,lanesTop-4,trackEnd,lanesBottom-lanesTop+11).fill(0xaf6e5d);
  g.rect(0,lanesTop,trackEnd,lanesBottom-lanesTop).fill(0xba7e6e);
  for (const lane of [-57,-31,37,56]) g.rect(0,screenY(lane),trackEnd,2).fill(0xe2b8a0);
  for (let i = 0; i < 150; i++) {
    const x = noise(i) * (trackEnd - 12);
    const y = lanesTop + 5 + noise(i * 17 + 12) * (lanesBottom - lanesTop - 10);
    g.ellipse(x,y,1.3 + noise(i*3),.52).fill({color:0x884e43,alpha:.26});
  }

  const left = screenX(field.boardLeft), right = screenX(field.boardRight);
  const boardTop = screenY(-34), boardBottom = screenY(34);
  g.rect(left,boardTop,right-left,boardBottom-boardTop).fill(0xf5ead8);
  g.rect(right-2.2,boardTop,2.2,boardBottom-boardTop).fill(0x6f5549);
  g.rect(left,boardBottom-1.5,right-left,1.5).fill(0xcebaa0);

  const sandEnd = screenX(field.sandEnd);
  const rimTop = screenY(-54), rimBottom = screenY(54);
  g.roundRect(trackEnd-4,rimTop-4,sandEnd-trackEnd+9,rimBottom-rimTop+10,4).fill(0x9e8867);
  g.rect(trackEnd,rimTop,sandEnd-trackEnd,rimBottom-rimTop).fill(0xddbe88);
  g.rect(trackEnd,rimTop,sandEnd-trackEnd,4).fill(0xbda277);
  g.rect(trackEnd,rimBottom-2,sandEnd-trackEnd,2).fill(0xf0d3a0);
  for (let i = 0; i < 310; i++) {
    const x = trackEnd+5 + noise(i*2)*(sandEnd-trackEnd-10);
    const y = rimTop+6 + noise(i*19+23)*(rimBottom-rimTop-11);
    g.ellipse(x,y,.6 + noise(i*5)*1.5,.47).fill({color: i % 3 ? 0xa88253 : 0xf9dfae,alpha:.36});
  }
  for (let i = 1; i < 8; i++) {
    const x = trackEnd + i * (sandEnd-trackEnd)/8;
    g.rect(x,rimBottom+7,1.8,i%2 ? 5 : 9).fill(0xa99a7b);
  }
  g.rect(0,566,width,1.5).fill(0xaeb799);
}

function createDrawing(root: Container) {
  eventGround(root);
  const shadows = new Graphics(), person = new Graphics(), sand = new Graphics();
  person.scale.set(scale);
  root.addChild(shadows,person,sand);
  return {shadows,person,sand};
}

export const bookbinderLongJumpScene: SceneDefinition<ReturnType<typeof longJumpPose>, ReturnType<typeof createDrawing>> = {
  settings: bookbinderLongJumpSettings,
  pose: longJumpPose,
  createDrawing,
  draw({shadows,person,sand}, {time,body,hipOffset,artist,feet}) {
    const sinceLanding = time - longJumpFrames.lands / fps;
    shadows.clear();
    for (const side of ['far','near'] as const) {
      const foot = feet[side];
      shadows.ellipse(screenX(foot.station + 5),screenY(foot.z)+1.8,21+foot.lift*.13,3.1+foot.lift*.025)
        .fill({color:0x544231,alpha:.17-foot.lift*.00145});
      if (sinceLanding >= 0) {
        const strength = clamp(sinceLanding*20);
        shadows.ellipse(screenX(landingFeet[side].contactX),screenY(foot.z)+1.4,12.5,2.3)
          .fill({color:0xac895b,alpha:.55*strength});
      }
    }
    person.clear();
    person.position.set(screenX(body.x),screenY(0)+hipOffset*scale);
    drawArtist(person,artist);
    sand.clear();
    if (sinceLanding < 0 || sinceLanding > .53) return;
    for (const [lane,foot] of [landingFeet.near,landingFeet.far].entries()) {
      for (let j=0; j<13; j++) {
        const t = sinceLanding - (j%4)*.012, seed = 23*lane+j;
        const lift = (40+78*noise(3*seed))*t - 205*t*t;
        if (t <= 0 || lift <= 0) continue;
        const dx = (100*noise(seed+17)-52) * t + 5*noise(j+4);
        const depth = foot.z + 5*noise(seed+41);
        const x = screenX(foot.contactX + dx), y = screenY(depth) - lift*scale;
        sand.ellipse(x,y,.75+noise(seed+12)*1.7,.54+noise(seed+3)*.65)
          .fill({color:j%3 ? 0xe5c18b : 0xa88253,alpha:.82*(1-clamp(t/.50))});
      }
    }
  },
};
