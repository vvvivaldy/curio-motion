import type { Graphics } from 'pixi.js';

export interface ArtistPose {
  facing: -1 | 1;
  /** Cycles, with the near foot making contact at zero. */
  phase: number;
  walking: boolean;
  view: 'profile' | 'front' | 'threeQuarter' | 'back';
  /** Exact sole anchors in this drawing's coordinates before mirroring, with floor y=0. */
  nearFoot?: readonly [number, number];
  farFoot?: readonly [number, number];
  /** Optional separately drawn head view, for a look without changing the torso view. */
  headView?: ArtistPose['view'];
  /** Normalized forward working gesture. Zero hangs, one reaches. */
  reach?: number;
  /** Normalized load, giving the torso and knees a little compression. */
  load?: number;
}

type Point = [number, number];
type Transform = (x: number, y: number) => Point;
type Side = -1 | 1;
type Bend = [Point, Point, Point];
const ink = 0x302728;
const colors = {
  skin: 0xc88260, skinLight: 0xe2a47b, skinShadow: 0xa45f49,
  linen: 0xd7a16c, linenDark: 0x9a644a, linenLight: 0xf0c18d,
  apron: 0x456560, apronDark: 0x304b48, apronLight: 0x799084,
  pocket: 0x55736a, stitch: 0xd5b983, brass: 0xba8643, bone: 0xe5cfaa,
  hair: 0x3d373b, hairLight: 0x9d8377, grey: 0xbfa090,
  trouser: 0x564349, trouserFar: 0x463640, trouserLight: 0x826268,
  boot: 0x744a3b, bootFar: 0x593c36, sole: 0x33282a, lace: 0xd4a779,
};
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const saturate = (v: number | undefined) => Number.isFinite(v) ? Math.max(0, Math.min(1, v!)) : 0;
const wrap = (t: number) => t - Math.floor(t);
const smooth = (u: number) => u * u * (3 - 2 * u);
const bump = (u: number) => 16 * u * u * (1 - u) * (1 - u);
const add = (a: Point, b: Point): Point => [a[0] + b[0], a[1] + b[1]];
const sub = (a: Point, b: Point): Point => [a[0] - b[0], a[1] - b[1]];
const scaled = (a: Point, n: number): Point => [a[0] * n, a[1] * n];
const unit = (v: Point): Point => scaled(v, 1 / (Math.hypot(...v) || 1));
const across = (v: Point): Point => [-v[1], v[0]];

function pen(g: Graphics, transform: Transform) {
  const p = {
    m(x: number, y: number) { g.moveTo(...transform(x, y)); return p; },
    l(x: number, y: number) { g.lineTo(...transform(x, y)); return p; },
    q(x: number, y: number, a: number, b: number) {
      g.quadraticCurveTo(...transform(x, y), ...transform(a, b)); return p;
    },
    c(x: number, y: number, a: number, b: number, u: number, v: number) {
      g.bezierCurveTo(...transform(x, y), ...transform(a, b), ...transform(u, v)); return p;
    },
    shape(fill: number, width = 1.75, outline = ink) {
      g.closePath().fill(fill);
      if (width) g.stroke({ color: outline, width, join: 'round', cap: 'round' });
      return p;
    },
    line(color: number, width = 1.3) {
      g.stroke({ color, width, join: 'round', cap: 'round' }); return p;
    },
    oval(x: number, y: number, rx: number, ry: number, fill: number, width = 0) {
      const k = .55228475;
      return p.m(x + rx, y)
        .c(x + rx, y + ry * k, x + rx * k, y + ry, x, y + ry)
        .c(x - rx * k, y + ry, x - rx, y + ry * k, x - rx, y)
        .c(x - rx, y - ry * k, x - rx * k, y - ry, x, y - ry)
        .c(x + rx * k, y - ry, x + rx, y - ry * k, x + rx, y).shape(fill, width);
    },
  };
  return p;
}
type Pen = ReturnType<typeof pen>;

function legKnee(hip: Point, ankle: Point): Point {
  const thigh = 40;
  const shin = 40;
  const delta = sub(ankle, hip);
  const distance = Math.hypot(...delta);
  const direction = unit(delta);
  const along = distance === 0 ? 0 : (thigh ** 2 - shin ** 2 + distance ** 2) / (2 * distance);
  const offset = Math.sqrt(Math.max(0, thigh ** 2 - along ** 2));
  return add(add(hip, scaled(direction, along)), scaled(across(direction), -offset));
}

function footCycle(phase: number) {
  const stance = .60;
  const stride = 58;
  if (phase < stance) return { travel: stride * (.5 - phase / stance), lift: 0, tilt: 0 };
  const u = (phase - stance) / (1 - stance);
  // Match the ground-relative horizontal tangent at toe-off and at heel contact.
  const tangent = -stride * (1 - stance) / stance;
  return {
    travel: stride * (smooth(u) - .5) + tangent * u * (1 - u) * (1 - 2 * u),
    lift: 19 * bump(u),
    tilt: .24 * bump(u) * (1 - 2 * u),
  };
}

function limb(p: Pen, chain: Bend, widths: [number, number, number], fill: number, outline = 1.75) {
  const [start, joint, end] = chain;
  const a = unit(sub(joint, start));
  const b = unit(sub(end, joint));
  const mid = unit(add(a, b));
  const [r0, r1, r2] = widths;
  const corners = (sign: number): [Point, Point, Point, Point, Point] => {
    const k = add(joint, scaled(across(mid), r1 * sign));
    return [
      add(start, scaled(across(a), r0 * sign)),
      add(k, scaled(a, -Math.min(5, r1 * .5))),
      k,
      add(k, scaled(b, Math.min(5, r1 * .5))),
      add(end, scaled(across(b), r2 * sign)),
    ];
  };
  const [a0, a1, cornerA, a2, a3] = corners(1);
  const [b0, b1, cornerB, b2, b3] = corners(-1);
  p.m(...a0).l(...a1).q(...cornerA, ...a2).l(...a3).q(...add(end, scaled(b, 2)), ...b3)
    .l(...b2).q(...cornerB, ...b1).l(...b0).q(...add(start, scaled(a,-r0*.65)), ...a0);
  p.shape(fill, outline);
}

function boot(p: Pen, broad: boolean, back: boolean, far: boolean) {
  const leather = far ? colors.bootFar : colors.boot;
  if (broad) {
    p.m(-9,-12).q(0,-15,8,-12).q(8,-9,12,-6).q(15,-3,12,0)
      .l(-11,0).q(-14,-2,-12,-5).q(-10,-9,-9,-12).shape(ink,0);
    p.m(-8,-11).q(0,-13,7,-11).q(8,-7,11,-5).q(12,-3,10,-3)
      .l(-10,-3).q(-11,-4,-10,-6).q(-9,-9,-8,-11).shape(leather,0);
    if (back) p.m(-4,-10).l(-4,-5).q(0,-4,4,-5).l(4,-10).line(colors.lace,.85);
    else {
      p.m(-6,-5).q(0,-7,6,-5).line(colors.lace,.9);
      p.m(-4,-9).l(4,-9).m(-4,-7).l(4,-7).line(colors.lace,.85);
    }
    return;
  }
  p.m(-11,-12).q(-5,-16,6,-12).q(8,-8,12,-7).q(22,-8,25,-4)
    .q(27,-1,23,0).l(-10,0).q(-15,0,-14,-5).q(-14,-10,-11,-12).shape(ink,0);
  p.m(-10,-11).q(-3,-14,5,-11).q(7,-8,12,-6).q(20,-7,23,-4)
    .q(24,-3,22,-3).l(-11,-3).q(-13,-4,-12,-6).q(-12,-9,-10,-11).shape(leather,0);
  p.m(-11,-3).q(7,-2,21,-3).line(colors.sole,1.05);
  p.m(13,-5).l(8,-7).m(9,-6).l(5,-9).line(colors.lace,.90);
  p.m(-9,-10).q(-6,-10,-5,-6).line(colors.bootFar,1.05);
}

function hand(g: Graphics, wrist: Point, elbow: Point, facing: Side, far: boolean, curl: number) {
  const axis = unit(sub(wrist, elbow));
  const side: Point = [axis[1] * facing, -axis[0] * facing];
  const p = pen(g, (x,y) => add(wrist, add(scaled(side,x),scaled(axis,y))));
  // The fingers share an attached palm; the thumb branches from its side.
  const tip = mix(19, 14.2, curl);
  p.m(-4,-4).c(-7,-1,-8,2,-9,6).q(-11,10,-8,11).q(-6,12,-4,8)
    .q(-5,14,-1,tip-1).q(1,tip+2,3,tip).q(5,tip+1,6,tip-2.4)
    .q(8,tip-3,8.5,tip-5.8).c(10,9,9,4,6.5,1).l(4,-4)
    .shape(far ? colors.skinShadow : colors.skin);
  if (far) return;
  p.m(-3,7).q(-.5,5,2,5.5).m(2,tip-1.5).q(1.6,tip-4,1.7,tip-6)
    .m(5.8,tip-2.9).q(5.2,tip-5,5.4,tip-6.7).line(colors.skinShadow,.9);
  p.m(-3,-.3).q(-.5,-1,1.5,.1).line(colors.skinLight,.9);
  p.m(-6,3.2).q(-6.5,5,-7,6.1).line(colors.bone,1.4);
}

function shirtAndApron(p: Pen, view: ArtistPose['view']) {
  const profile = view === 'profile', back = view === 'back', three = view === 'threeQuarter';
  if (profile) {
    p.m(-11,-158).c(-24,-154,-29,-143,-28,-127).c(-31,-108,-28,-88,-22,-78)
      .q(-2,-68,21,-79).c(23,-96,28,-103,25,-117).c(19,-135,20,-148,7,-157)
      .q(-1,-161,-11,-158).shape(colors.linen,2.1);
    p.m(-24,-128).q(-26,-109,-22,-86).q(-16,-81,-9,-81)
      .q(-16,-105,-18,-131).q(-21,-135,-24,-128).shape(colors.linenDark,0);
    p.m(-22,-150).q(-24,-139,-12,-135).m(8,-154).q(13,-146,15,-139).line(colors.linenLight,1.4);
    p.m(10,-143).q(16,-144,19,-139).c(20,-128,22,-121,27,-113)
      .c(29,-96,29,-82,23,-68).q(3,-57,-19,-65).c(-20,-76,-17,-91,-13,-107)
      .q(2,-115,10,-143).shape(colors.apron,2);
    p.m(-15,-106).q(2,-98,24,-105).q(14,-111,-9,-112).q(-16,-111,-15,-106).shape(colors.apronDark,1.05);
    p.m(-17,-107).q(-24,-109,-28,-106).q(-33,-99,-36,-102).q(-35,-108,-26,-111)
      .q(-22,-114,-18,-111).shape(colors.apronDark,1.1);
    p.m(3,-138).q(-1,-147,-3,-152).q(2,-155,5,-151).l(11,-140)
      .q(10,-137,3,-138).shape(colors.apronDark,1.05);
    p.m(18,-132).q(20,-120,22,-116).m(-13,-71).q(4,-65,20,-71).line(colors.apronLight,1.05);
    drawPocket(p, 2, -91, .79);
    return;
  }
  const right = three ? 30 : 34;
  p.m(-13,-157).c(-26,-154,-36,-149,-37,-135).c(-35,-122,-30,-100,-28,-84)
    .q(-2,-75,right,-84).c(right+3,-102,right+5,-120,right+5,-136)
    .c(right+3,-151,21,-154,11,-157).q(-1,-163,-13,-157).shape(colors.linen,2.1);
  p.m(-33,-136).q(-32,-111,-25,-89).l(-17,-85).q(-24,-112,-23,-132)
    .q(-27,-139,-33,-136).shape(colors.linenDark,0);
  p.m(-15,-153).l(-7,-144).l(0,-150).l(9,-144).l(16,-153).line(colors.linenDark,1.25);
  const a = three ? -17 : -21;
  const b = three ? 23 : 22;
  if (back) {
    p.m(-19,-152).q(-15,-153,-12,-150).l(20,-110).l(14,-106).q(-3,-127,-19,-152).shape(colors.apron,1.05);
    p.m(14,-152).q(18,-153,22,-150).l(-14,-107).l(-21,-109).q(1,-137,14,-152).shape(colors.apron,1.05);
    p.m(-29,-111).q(1,-115,31,-112).l(28,-103).q(-1,-100,-28,-103).shape(colors.apronDark,1.15);
    p.m(-28,-103).q(-32,-84,-29,-69).q(-24,-63,-18,-65).q(-20,-82,-18,-102).shape(colors.apron,1.4);
    p.m(20,-104).q(22,-80,19,-64).q(26,-64,30,-69).l(27,-105).shape(colors.apron,1.4);
    p.m(1,-108).q(-9,-116,-12,-111).q(-14,-104,-5,-104).l(1,-108)
      .q(8,-115,14,-112).q(18,-106,11,-104).l(1,-108)
      .q(0,-96,-8,-90).m(2,-106).q(7,-99,11,-95).line(colors.apronDark,2.6);
    p.oval(1,-107,3.8,3.3,colors.apronDark,1);
    p.m(-10,-88).q(2,-83,14,-87).line(colors.linenLight,1.3);
    return;
  }
  p.m(a,-151).q(a+3,-153,a+7,-151).l(a+11,-132).l(a+6,-131)
    .q(a+2,-141,a,-151).shape(colors.apronDark,1.1);
  p.m(b-4,-151).q(b,-152,b+3,-151).l(b-3,-131).l(b-8,-130).l(b-4,-151).shape(colors.apronDark,1.1);
  p.m(a+4,-137).q(2,-142,b-3,-137).c(b-2,-125,b,-121,right-1,-113)
    .c(right+3,-98,right+1,-78,right+4,-68).c(17,-62,-11,-62,-27,-68)
    .c(-28,-82,-30,-101,-26,-114).q(a+1,-125,a+4,-137).shape(colors.apron,2);
  p.m(-26,-112).q(0,-109,right-2,-113).l(right,-106).q(3,-102,-27,-105).shape(colors.apronDark,1.1);
  p.m(-25,-103).q(-21,-86,-25,-71).q(-17,-65,-12,-66).q(-19,-82,-18,-103)
    .shape(colors.apronDark,0);
  p.m(-19,-70).q(4,-66,right-2,-72).line(colors.apronLight,1);
  p.m(a+8,-134).q(a+7,-121,a+2,-115).m(b-6,-133).q(b-5,-122,b-2,-117).line(colors.apronLight,1);
  p.oval(a+7,-135,2.3,2.3,colors.brass,.8);
  p.oval(b-7,-136,2.2,2.2,colors.brass,.8);
  drawPocket(p, three ? 7 : 4, -90, three ? .9 : 1);
  p.m(-23,-76).q(-24,-80,-22,-82).m(-19,-75).l(-18,-78).line(colors.stitch,1);
}

function drawPocket(p: Pen, x: number, y: number, width: number) {
  const toolTip = x + 8 * width;
  // A light bone folder, tucked into the patch pocket behind its facing.
  p.m(toolTip-3,y+1).l(toolTip-1,y-15).q(toolTip,y-20,toolTip+3,y-19)
    .q(toolTip+6,y-17,toolTip+5,y-14).l(toolTip+3,y+3).shape(colors.bone,1.05);
  p.m(x-12*width,y-1).q(x,y+.5,x+14*width,y-2).l(x+12*width,y+13)
    .q(x+4*width,y+17,x-9*width,y+15).q(x-11*width,y+11,x-12*width,y-1)
    .shape(colors.pocket,1.25);
  p.m(x-9*width,y+2).q(x,y+3,x+11*width,y+1).line(colors.apronLight,.95);
  p.m(x-7*width,y+10).l(x-4*width,y+11).m(x-2*width,y+12).l(x+width,y+12)
    .m(x+3*width,y+12).l(x+6*width,y+11).line(colors.stitch,.8);
  p.oval(x-9*width,y+2,1.05,1.05,colors.brass);
}

function drawNeck(p: Pen, view: ArtistPose['view']) {
  const profile = view === 'profile';
  p.m(profile ? -15 : -12,-177).q(-2,-181,profile ? 8 : 14,-175)
    .q(8,-161,profile ? 14 : 17,-155).q(0,-145,-15,-156)
    .q(-12,-164,profile ? -15 : -12,-177).shape(view === 'back' ? colors.skinShadow : colors.skin,1.5);
  if (view !== 'back') p.m(-11,-162).q(-1,-157,6,-158).line(colors.skinShadow,1.05);
}

function profileHead(p: Pen) {
  // Swept crown, uninterrupted nose/jaw line, and a visible ear behind the spectacle.
  p.m(-19,-184).c(-23,-198,-15,-207,-3,-208).c(7,-209,17,-205,20,-197)
    .q(22,-193,22,-187).c(24,-185,29,-183,33,-180).q(37,-177,33,-174)
    .q(30,-172,25,-173).q(28,-169,25,-166).q(30,-162,26,-159)
    .c(18,-152,8,-152,2,-157).q(-5,-161,-9,-172).q(-18,-171,-19,-184).shape(colors.skin,2.1);
  p.m(1,-177).c(5,-179,13,-177,17,-173).q(22,-169,20,-165)
    .c(14,-162,7,-163,4,-167).q(1,-170,1,-177).shape(colors.skinLight,0);
  p.m(-19,-176).q(-25,-185,-25,-192).c(-28,-202,-19,-210,-7,-210)
    .c(6,-210,18,-211,22,-202).q(23,-197,20,-192)
    .q(17,-196,14,-199).q(6,-193,-5,-194).q(-8,-186,-10,-171)
    .q(-18,-170,-19,-176).shape(colors.hair,1.8);
  p.m(-22,-189).q(-18,-197,-5,-197).q(-12,-195,-8,-190).l(-12,-177)
    .q(-19,-176,-22,-189).shape(colors.grey,0);
  p.m(-22,-199).q(-14,-206,1,-205).m(-10,-205).q(6,-210,16,-204)
    .m(-4,-199).q(6,-201,13,-205).line(colors.hairLight,1);
  p.m(-10,-184).c(-15,-188,-20,-183,-16,-177).q(-12,-172,-8,-176).shape(colors.skin,1.35);
  p.m(-14,-181).q(-14,-183,-11,-181).q(-10,-179,-12,-178).line(colors.skinShadow,1);
  p.oval(-12,-174,1.9,2.3,colors.brass,.8);
  p.m(9,-187).q(15,-191,20,-188).line(colors.hair,1.6);
  p.m(12,-183).q(16,-185,20,-183).line(ink,1.1);
  p.oval(17.6,-182.0,1.25,1.7,ink);
  p.m(6,-186).q(12,-189,22,-185).q(25,-178,19,-174)
    .q(11,-172,7,-178).q(5,-182,6,-186).line(colors.brass,1.65);
  p.m(6,-184).q(-3,-185,-12,-183).m(25,-177).q(29,-177,29,-175).line(ink,1.05);
  p.m(19,-167).q(23,-165,26,-167).m(20,-161).q(23,-160,25,-161).line(colors.skinShadow,1.0);
}

function faceHead(p: Pen, three: boolean) {
  const shift = three ? 6 : 0;
  p.m(-23,-184).c(-25,-199,-14,-208,-2,-209).c(12,-210,24,-204,27,-191)
    .q(28,-185,three ? 29 : 26,-179).q(three ? 36 : 29,-175,three ? 30 : 25,-172)
    .q(28,-163,19,-158).c(11,-152,-5,-152,-15,-158).q(-24,-165,-23,-184).shape(colors.skin,2);
  p.m(-21,-181).c(-24,-202,-16,-210,-4,-210).c(10,-210,23,-211,28,-201)
    .q(31,-194,27,-185).q(23,-188,20,-197).q(9,-191,1,-192)
    .q(-4,-192,-7,-194).q(-14,-189,-16,-177).q(-22,-175,-21,-181).shape(colors.hair,1.8);
  p.m(-20,-200).q(-14,-206,0,-206).m(-9,-199).q(5,-202,14,-206)
    .m(10,-196).q(20,-200,24,-200).line(colors.hairLight,1.1);
  p.m(-22,-188).q(-18,-196,-12,-196).q(-12,-191,-16,-180)
    .q(-21,-178,-22,-188).shape(colors.grey,0);
  p.m(-17,-181).c(-24,-188,-30,-180,-25,-173).q(-21,-168,-17,-173).shape(colors.skin,1.45);
  p.m(-24,-178).q(-23,-182,-20,-178).line(colors.skinShadow,1.05);
  p.oval(-22,-171,1.8,2.3,colors.brass,.8);
  if (!three) {
    p.m(25,-183).q(33,-185,32,-178).q(31,-171,26,-172).shape(colors.skin,1.3);
    p.m(29,-180).q(30,-179,28,-176).line(colors.skinShadow,1.05);
  }
  p.m(-14,-174).c(-12,-178,-3,-177,1,-173).q(1,-167,-5,-165)
    .q(-16,-165,-14,-174).shape(colors.skinLight,0);
  p.m(15+shift,-176).q(24,-178,26,-174).q(27,-169,22,-167)
    .q(15,-167,15+shift,-176).shape(colors.skinLight,0);
  p.m(-12+shift,-186).q(-7+shift,-189,-2+shift,-187)
    .m(11+shift,-186).q(17+shift,-189,21+shift,-186).line(colors.hair,1.55);
  p.m(-10+shift,-181).q(-6+shift,-184,-2+shift,-181)
    .m(12+shift,-181).q(16+shift,-184,21+shift,-181).line(ink,1.05);
  p.oval(-5+shift+(three ? 1.8 : .8),-180.5,1.2,1.65,ink);
  p.oval(17+shift+(three ? 1.8 : .8),-180.5,1.2,1.65,ink);
  p.m(-15+shift,-185).q(-8+shift,-188,1+shift,-184).q(4+shift,-180,0+shift,-175)
    .q(-6+shift,-172,-12+shift,-175).q(-16+shift,-179,-15+shift,-185).line(colors.brass,1.4);
  p.m(9+shift,-184).q(17+shift,-188,24+shift,-184).q(25+shift,-178,22+shift,-175)
    .q(15+shift,-172,10+shift,-176).q(8+shift,-179,9+shift,-184).line(colors.brass,1.4);
  p.m(2+shift,-183).q(5+shift,-185,9+shift,-182).m(-15+shift,-183).l(-21,-183).line(colors.brass,1.35);
  p.m(7+shift,-182).q(7+shift,-178,three ? 19 : 11,-174).q(three ? 20 : 12,-171,5+shift,-172)
    .line(colors.skinShadow,1.3);
  p.m(0+shift,-164).q(7+shift,-161,16+shift,-166).m(4+shift,-159).q(9+shift,-158,14+shift,-161)
    .line(colors.skinShadow,1.1);
}

function backHead(p: Pen) {
  p.m(-24,-180).q(-30,-186,-30,-179).q(-30,-172,-23,-171)
    .l(23,-171).q(30,-172,30,-180).q(28,-186,24,-182).shape(colors.skinShadow,1.5);
  p.m(-26,-181).c(-29,-198,-19,-209,-7,-210).c(6,-210,22,-211,27,-196)
    .c(32,-187,26,-175,20,-165).q(8,-158,1,-163).q(-8,-160,-19,-165)
    .q(-24,-171,-26,-181).shape(colors.hair,2);
  p.m(-23,-179).q(-22,-170,-18,-168).q(-9,-164,-5,-166)
    .q(-17,-170,-19,-183).shape(colors.grey,0);
  p.m(-23,-193).q(-21,-204,-6,-206).m(-15,-191).q(-9,-202,4,-205)
    .m(-5,-173).q(15,-177,21,-193).m(14,-169).q(24,-175,26,-188).line(colors.hairLight,1.2);
  p.m(-8,-172).q(-5,-179,3,-178).q(11,-179,15,-172)
    .q(12,-169,7,-169).q(0,-170,-8,-172).shape(colors.apronDark,1);
  p.m(-4,-173).q(4,-172,10,-175).line(colors.apronLight,1);
}

export function drawArtist(g: Graphics, pose: ArtistPose): void {
  const { facing, view, walking } = pose;
  const phase = walking && Number.isFinite(pose.phase) ? wrap(pose.phase) : 0;
  const reach = saturate(pose.reach), load = saturate(pose.load);
  const profile = view === 'profile', back = view === 'back';
  const three = view === 'threeQuarter', broad = !profile && !three;
  const sideWidth = profile ? 4.5 : three ? 13.5 : 17;
  const forward = profile ? 1 : three ? .7 : .12;
  const bodyDrop = (walking ? 1.65 - 1.65 * Math.cos(4 * Math.PI * (phase - .25)) : 0) + 5 * load + 1.6 * reach;
  const lean = (walking ? 2.8 : 0) + 6 * load + 5 * reach;
  const balance = walking && !profile ? 1.7 * Math.sin(2 * Math.PI * phase) : 0;
  const body: Transform = (x,y) => [
    facing * (x + balance + (-y - 77) / 123 * lean * (three || profile ? 1 : .33)),
    y + bodyDrop,
  ];
  const p = pen(g, body);
  const leg = (side: Side) => {
    const clock = wrap(phase + (side === 1 ? 0 : .5));
    const contact = walking ? footCycle(clock) : { travel: profile ? side * 8 : 0, lift: 0, tilt: 0 };
    const viewSide = back ? -side : side;
    const offset = viewSide * sideWidth;
    const requested = side === 1 ? pose.nearFoot : pose.farFoot;
    const target = requested?.every(Number.isFinite) ? requested : undefined;
    const bootTilt = broad || target ? 0 : contact.tilt;
    const clearance = Math.max(0, -14 * Math.sin(bootTilt), 25 * Math.sin(bootTilt));
    const foot: Point = target ? [facing * target[0], target[1]]
      : [facing * (offset + contact.travel * forward), -contact.lift - clearance];
    const shoeTransform: Transform = (x, y) => [
      foot[0] + facing * (x * Math.cos(bootTilt) - y * Math.sin(bootTilt)),
      foot[1] + x * Math.sin(bootTilt) + y * Math.cos(bootTilt),
    ];
    const ankle = shoeTransform(0,-10);
    const sagittalHip: Point = [0, (walking ? -83 : -85) + bodyDrop];
    const sagittalAnkle: Point = [contact.travel, ankle[1]];
    const knee = legKnee(sagittalHip, sagittalAnkle);
    const hip: Point = [facing * (offset * .63 + balance), sagittalHip[1]];
    const anchoredKnee = target ? legKnee([hip[0] * facing, hip[1]], [target[0], ankle[1]]) : undefined;
    const chain: Bend = anchoredKnee
      ? [hip, [facing * anchoredKnee[0], anchoredKnee[1]], ankle]
      : [hip, [facing * (offset * .91 + knee[0] * forward + (broad ? viewSide * 2 : 0)), knee[1]], ankle];
    return { chain, shoeTransform, far: side < 0 };
  };
  const drawLeg = (side: Side) => {
    const {chain,shoeTransform,far}=leg(side);
    const world = pen(g,(x,y)=>[x,y]);
    const [hip,knee,ankle]=chain;
    limb(world,[hip,knee,[ankle[0],ankle[1]+1.4]],[12,9.4,6.7],far?colors.trouserFar:colors.trouser);
    world.m(knee[0] + facing * 4.2,knee[1]-4.8)
      .q(knee[0]+facing*1.6,knee[1]+1.2,knee[0]-facing*2,knee[1]+2.6).line(colors.trouserLight,.82);
    world.m(ankle[0]-5.4,ankle[1]-3.1).q(ankle[0],ankle[1]-1.8,ankle[0]+5.4,ankle[1]-3.1).line(ink,1.1);
    boot(pen(g,shoeTransform),broad,back,far);
  };
  const drawArm = (side: Side) => {
    const viewSide = back ? -side : side, far = side < 0;
    const swing = walking ? -Math.cos(2 * Math.PI * (phase + (far ? .5 : 0))) : 0;
    const effort = reach * (far ? .86 : 1);
    const shoulderX = profile ? (far ? 9 : -13) : viewSide * (three ? (far ? 19 : 21) : 26);
    const shoulder = body(shoulderX, -139 + (far && three ? 2 : 0));
    const elbow = body(shoulderX + (profile ? -4 : viewSide * 9) + forward * (8*swing*(1-effort) + 15*effort), -108 - 9*effort + 2*load);
    const wrist = body(shoulderX + (profile ? 7 : viewSide * 6) + forward * (15*swing*(1-effort) + 43*effort), -82 - 34*effort + 1*load);
    const world = pen(g,(x,y)=>[x,y]);
    const upperAxis = unit(sub(elbow, shoulder)), lowerAxis = unit(sub(wrist, elbow));
    const handJoin=add(wrist,scaled(lowerAxis,2));
    limb(world, [shoulder, elbow, handJoin], [7.8,6.3,4.25], far ? colors.skinShadow : colors.skin);
    if (!far) {
      const seam = add(elbow,scaled(across(lowerAxis),2.5 * facing));
      const fade = add(wrist,scaled(across(lowerAxis),1.8 * facing));
      world.m(...seam).q(...mixPoint(seam,fade,.56),...fade).line(colors.skinLight,1.2);
    }
    hand(g, wrist, elbow, facing, far, Math.max(effort * .48, load));
    const sleeveFold = add(mixPoint(shoulder,elbow,.70),scaled(across(upperAxis),.4));
    const sleeveEnd = mixPoint(shoulder,elbow,.85);
    limb(world,[shoulder,sleeveFold,sleeveEnd],[11,9.6,8.3],far ? colors.linenDark : colors.linen);
    const cuffStart = mixPoint(shoulder,elbow,.75);
    const cuffNormal = across(lowerAxis);
    world.m(...add(cuffStart,scaled(cuffNormal,-7.7))).q(...cuffStart,...add(cuffStart,scaled(cuffNormal,7.7)))
      .line(far ? colors.linen : colors.linenLight,2.0);

  };

  drawLeg(-1);
  drawLeg(1);
  // Back view gives both arms their visible backs, outside the shoulder contour.
  drawArm(-1);
  drawNeck(p, view);
  shirtAndApron(p, view);
  drawArm(1);
  const headView = pose.headView ?? view;
  if (headView === 'profile') profileHead(p);
  else if (headView === 'back') backHead(p);
  else faceHead(p, headView === 'threeQuarter');
}

function mixPoint(a: Point, b: Point, t: number): Point {
  return [mix(a[0],b[0],t), mix(a[1],b[1],t)];
}
