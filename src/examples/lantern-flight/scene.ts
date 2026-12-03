import {Container, Graphics} from 'pixi.js';
import type {SceneDefinition} from '../../core/stage';
import {lanternFlightSettings} from './settings';
import {lanternPose, type LanternPose} from './motion';

const ink = 0x182b35;
function room(g: Graphics) {
  g.rect(-120,-60,970,520).fill(0x233d47);
  for (let x = 20; x < 820; x += 24) {
    g.rect(x, -50, 1, 415).fill({color:0x688282,alpha:.14});
    for (let y = 11; y < 320; y += 38) {
      g.poly([x-3,y,x,y-5,x+3,y,x,y+5]).fill({color:0x849591,alpha:.12});
    }
  }
  g.moveTo(20,294).lineTo(20,137).bezierCurveTo(20,-3,291,-3,291,137)
    .lineTo(291,294).closePath().fill(0x111f2a).stroke({color:0x756951,width:4});
  g.moveTo(30,282).lineTo(30,137).bezierCurveTo(30,14,281,14,281,137)
    .lineTo(281,282).closePath().fill(0x426471);
  g.circle(104,103,34).fill(0xc8d7bf);
  for(const [x,y,r] of [[91,94,5],[109,123,3],[117,91,3],[86,109,2]]) g.circle(x,y,r).fill(0xb9cbb5);
  for(const [x,y] of [[58,124],[143,68],[165,104],[205,83],[224,103],[244,135],[72,147]]) {
    g.circle(x,y,1.3).fill(0xd2d8be);
  }
  g.moveTo(30,224).quadraticCurveTo(56,212,87,188).quadraticCurveTo(123,158,159,181)
    .quadraticCurveTo(188,193,213,167).quadraticCurveTo(249,131,281,151)
    .lineTo(281,282).lineTo(30,282).closePath().fill(0x355360);
  for(const [x,y,h] of [[44,277,46],[86,278,33],[121,278,59],[196,278,25],[222,278,42],[264,278,58]]) {
    g.moveTo(x,y).quadraticCurveTo(x-3,y-h*.65,x+5,y-h).stroke({width:1.6,color:0x263e48});
    for (let i=0;i<4;i++) {
      const by=y-8-i*h*.16, side=i%2?1:-1;
      g.moveTo(x,by).quadraticCurveTo(x+side*13,by-1,x+side*17,by-17)
        .quadraticCurveTo(x+side*6,by-17,x,by).fill(0x294650);
    }
  }
  g.rect(152,39,6,246).fill(0x283c42);
  g.rect(29,174,253,5).fill(0x293d44);
  g.roundRect(11,283,290,11,4).fill(0x526265).stroke({color:ink,width:2});
  g.moveTo(-100,362).lineTo(800,308).lineTo(900,480).lineTo(-100,480).fill(0x182e37);
  // A small wall bracket supports the visible top of the cord.
  g.poly([447,18,486,16,480,22,452,30]).fill(0x9b865e).stroke({color:ink,width:2});
  g.circle(473,27,5).fill(0x69634d).stroke({color:0xc2a675,width:2});
}

function shelf(g: Graphics,p: LanternPose) {
  const {x,y}=p.cushion;
  g.poly([x-115,y+32,x+75,y+15,x+146,y+23,x-61,y+47]).fill(0x777362).stroke({color:ink,width:2});
  g.poly([x-115,y+32,x-61,y+47,x+146,y+23,x+146,y+32,x-61,y+58,x-115,y+42]).fill(0x424e4b);
  for(const dx of [-60,72]) g.poly([x+dx,y+54,x+dx+14,y+52,x+dx+11,y+139,x+dx+2,y+141]).fill(0x394845);
  // A stitched pin cushion, with its top tangent at the landing anchor.
  g.moveTo(x-78,y+18).bezierCurveTo(x-70,y+8,x-35,y-1,x,y)
    .bezierCurveTo(x+30,y-4,x+74,y-2,x+85,y+4)
    .quadraticCurveTo(x+92,y+12,x+72,y+23).quadraticCurveTo(x+15,y+35,x-66,y+35)
    .quadraticCurveTo(x-83,y+30,x-78,y+18).fill(0xae7069).stroke({color:ink,width:2});
  g.moveTo(x-76,y+23).quadraticCurveTo(x-47,y+35,x+79,y+12)
    .stroke({color:0x734f51,width:2});
  for(let i=0;i<18;i++) {
    const sx=x-64+i*8, sy=y+25+3*Math.sin(i/4)-i*.63;
    g.moveTo(sx,sy).lineTo(sx+3,sy-.7).stroke({color:0xe1b393,width:1});
  }
  // The secondary receiver is the narrow brass lip on the cushion's front seam.
  const b=p.brass;
  g.roundRect(b.x-18,b.y-2,36,4,2).fill(0x96855e).stroke({color:0x594e40,width:.9});
  for(const [cx,cy,energy,rx,ry] of [
    [p.clothLight.x,p.clothLight.y+4,p.clothLight.energy,14,2.7],
    [b.x,b.y,p.brassLight.energy,14,1.2]
  ]) {
    for(let i=3;i>0;i--) g.ellipse(cx,cy,rx*i/3,ry*i/3).fill({color:0xffdd94,alpha:energy*.32});
  }
}

function insect(g: Graphics,p: LanternPose) {
  const {wingHeight:h,cover,light} = p;
  for(let i=6;i>0;i--) g.ellipse(-17,3,i*6,i*5).fill({color:0xffc36e,alpha:light*.025});
  const edge={color:ink,width:1.4};
  g.moveTo(2,-4).bezierCurveTo(7,-6-h,1,-9-h,-6,-5-h)
    .quadraticCurveTo(-13,-3-h,0,-1).closePath().fill(0x8db1a9).stroke(edge);
  g.moveTo(-29,4).bezierCurveTo(-24,-8,-6,-9,4,-3).quadraticCurveTo(11,4,-3,11)
    .quadraticCurveTo(-21,17,-29,4).fill(0x736955).stroke(edge);
  g.moveTo(-28,3).quadraticCurveTo(-24,-3,-12,-2).lineTo(-9,9)
    .quadraticCurveTo(-22,15,-28,5).closePath().fill(0xffcd74);
  g.ellipse(-18,4,5,3).fill(0xffeba7);
  for(const x of [-11,-6]) g.moveTo(x,-2).quadraticCurveTo(x+3,3,x+3,8).stroke({color:0x655a48,width:1.2});
  // Closing the near elytron physically covers the lantern as the reflected light fades.
  g.moveTo(3,-4).bezierCurveTo(-4,-7-h,-27,-14-h,-34+cover*2,-10-h+cover*9)
    .bezierCurveTo(-38,-6-h+cover*21,-27,2+cover*16, -14,1+cover*12)
    .quadraticCurveTo(-3,4+cover*6,3,-4).fill(0xb9cbb0).stroke(edge);
  // These ribs rotate across the visible shell as it folds over the abdomen.
  const ribY = -8 - h * .52 + 13 * cover;
  g.moveTo(0,-4).quadraticCurveTo(-20,ribY,-31,-9-h*.89+13*cover)
    .stroke({color:0x708d82,width:1.15});
  g.moveTo(-12,-7-h*.42+8*cover).quadraticCurveTo(-18,-8-h*.65+12*cover,-23,-10-h*.78+6*cover)
    .stroke({color:0x849f90,width:1});
  if(cover>0) {
    g.moveTo(-7,-1).quadraticCurveTo(-13,9,-25,11)
      .stroke({color:0x7d9789,alpha:cover,width:1});
    g.moveTo(-15,-4).quadraticCurveTo(-22,-7,-28,-5)
      .stroke({color:0xd9dfbd,alpha:cover,width:1.25});
  }
  g.ellipse(4,-1,9,8).fill(0x8c7960).stroke(edge);
  g.moveTo(7,-6).quadraticCurveTo(8,-18,16,-19).moveTo(12,-5).quadraticCurveTo(17,-15,23,-14)
    .stroke({color:0xbdb79a,width:1.3});
  g.ellipse(13,-3,7,7).fill(0xd1a37c).stroke(edge);
  g.ellipse(16,-4,2.4,3.2*(1-cover)+.5).fill(ink);
  g.circle(16.6,-5,0.8).fill({color:0xf5dfaa,alpha:1-cover});
  for(const [color,width] of [[ink,2.7],[0xcba785,1.7]]) {
    g.moveTo(-4,7).lineTo(-8,12).lineTo(-12,13).moveTo(3,6).lineTo(4,12).lineTo(8,13)
      .stroke({color,width});
  }
  const tipX = p.grip.x - p.body.x, tipY = p.grip.y - p.body.y;
  for(const [color,width] of [[ink,3.3],[0xe2b388,1.6]]) {
    g.moveTo(9,3).quadraticCurveTo(10,12,tipX-4,tipY+2).quadraticCurveTo(tipX-1,tipY+2,tipX,tipY)
      .stroke({color,width,cap:'round'});
  }
}

function cord(g: Graphics,p: LanternPose) {
  const {pivot,bead:b}=p;
  for(const [color,width] of [[0x172b32,3.5],[0xb1a78b,1.6]]) {
    g.moveTo(pivot.x,pivot.y).lineTo(b.x,b.y).stroke({color,width});
  }
  g.ellipse(b.x,b.y,6.6,9).fill(0xc38757).stroke({color:ink,width:1.6});
  g.moveTo(b.x-4,b.y-4).quadraticCurveTo(b.x-2,b.y-7,b.x+2,b.y-6)
    .stroke({color:0xe6b27a,width:1.4});
  g.moveTo(b.x-4,b.y+3).quadraticCurveTo(b.x,b.y+5,b.x+5,b.y+2)
    .stroke({color:0x976646,width:1});
  if(p.impact>.02) {
    for(const [dx,dy] of [[1,-.38],[1,.22]]) {
      const n=1-p.impact;
      g.moveTo(b.x+dx*(10+n*4),b.y+dy*12).lineTo(b.x+dx*(11+p.impact*4+n*4),b.y+dy*17)
        .stroke({color:0xf2c991,alpha:p.impact,width:1.3});
    }
  }
}

function drawing(root: Container) {
  const world = root.addChild(new Container());
  const back=world.addChild(new Graphics());
  room(back);
  return {world, background:world.addChild(new Graphics()), character:world.addChild(new Graphics())};
}
export const lanternFlightScene: SceneDefinition<LanternPose,ReturnType<typeof drawing>> = {
  settings:lanternFlightSettings, pose:lanternPose, createDrawing:drawing,
  draw({world,background,character},p) {
    world.scale.set(p.camera.zoom);
    world.position.set(360-p.camera.x*p.camera.zoom,200-p.camera.y*p.camera.zoom);
    background.clear();
    shelf(background,p);
    cord(background,p);
    character.clear();
    character.position.set(p.body.x,p.body.y);
    insect(character,p);
  }
};
