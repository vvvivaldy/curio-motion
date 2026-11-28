import assert from 'node:assert/strict';
import {add3,affineProject,dot3,sub3} from '../src/core/frame3';
import {relativeAngle} from '../src/core/kinematics';
import {isPinchPadCovered} from '../src/examples/hand-motion-study/art';
import {handMotionStudySettings,handStudyViews} from '../src/examples/hand-motion-study/settings';
import {handStudyPose,paperHalfThickness,paperNormal,studyMarks,tipOf,type Digit} from '../src/examples/hand-motion-study/pose';

const {fps,durationInFrames}=handMotionStudySettings;
const at=(frame:number)=>handStudyPose(frame/fps);
const tolerance=1e-7;
const close=(actual:number,expected:number)=>assert.ok(Math.abs(actual-expected)<tolerance,`${actual} vs ${expected}`);
const links=(digit:Digit)=>digit.joints.slice(1).map((point,i)=>Math.hypot(...sub3(point,digit.joints[i])));
const lengths=at(0).digits.map(links);
let pressContacts=0,gripContacts=0,largestThumbBend=0;

for(let frame=0;frame<durationInFrames;frame+=.125){
  const pose=at(frame);
  for(const [digit,shape] of pose.digits.entries()){
    for(const [joint,length] of links(shape).entries()) close(length,lengths[digit][joint]);
  }
  const radius=(digit:number)=>pose.digits[digit].radii[3];
  const tip=(digit:number)=>add3(tipOf(pose.digits[digit]),pose.wrist);
  if(pose.button){
    const button=pose.button.root[1]+pose.button.travel;
    const gap=button-tip(0)[1]-radius(0);
    assert.ok(gap>=-tolerance);
    for(const i of [1,2,3,4]) assert.ok(button-tip(i)[1]-radius(i)>2);
    if(frame>=studyMarks.pressTouch && frame<=studyMarks.pressRelease){
      close(gap,0);
      pressContacts++;
    }else close(pose.button.travel,0);
  }
  if(pose.paper){
    const [,mcp,ip,pad]=pose.digits[4].joints;
    for(const {yaw,elevation} of handStudyViews){
      const [a,b,c]=[mcp,ip,pad].map(point=>affineProject(point,{yaw,elevation,scale:1,origin:[0,0]}));
      const u=Math.atan2(b[1]-a[1],b[0]-a[0]),v=Math.atan2(c[1]-b[1],c[0]-b[0]);
      largestThumbBend=Math.max(largestThumbBend,Math.abs(relativeAngle(v,u)));
    }
    assert.ok(Math.abs(ip[0]-mcp[0])<6,'Thumb IP joint drifts sideways at the tag');
    for(const [i,side] of [[0,-1],[4,1]] as const){
      const gap=side*dot3(sub3(tip(i),pose.paper.grip),paperNormal)-radius(i)-paperHalfThickness;
      assert.ok(gap>=-tolerance);
      if(pose.paper.held) close(gap,0);
    }
    if(pose.paper.held){
      for(const view of handStudyViews){
        assert.ok(isPinchPadCovered(pose,{...view,scale:1.78,origin:[0,0]}),
          `The back pad protrudes from the card in ${view.title} at frame ${frame}`);
      }
      gripContacts++;
    }
    if(frame<=studyMarks.pinchLift||frame>=studyMarks.pinchLand){
      close(Math.hypot(...sub3(pose.paper.grip,pose.paper.rest)),0);
    }else assert.ok(pose.paper.held&&pose.paper.grip[1]>=pose.paper.rest[1]);
  }
}
assert.ok(pressContacts>0&&gripContacts>0);
assert.ok(largestThumbBend<34*Math.PI/180,'Projected thumb joint acquires a sharp kink');
const sideView={...handStudyViews[2],scale:1.78,origin:[0,0] as const};
const heldThumb=at(studyMarks.pinchHeld).digits[4].joints;
const [thumbBase,thumbPad]=[heldThumb[0],heldThumb[3]].map(point=>affineProject(point,sideView));
const thumbSpan=Math.hypot(thumbPad[0]-thumbBase[0],thumbPad[1]-thumbBase[1]);
const show26ThumbSpan=101.30316584193164;
assert.ok(thumbSpan/show26ThumbSpan>=.6&&thumbSpan/show26ThumbSpan<=.75);
assert.equal(at(studyMarks.pressDeep).button?.travel,7);
close(at(studyMarks.pinchHeld).paper!.grip[1]-at(studyMarks.pinchHeld).paper!.rest[1],24);
console.log('PASS hand motion study: fixed phalange lengths, isolated button contact and opposing paper pads',
  {samples:durationInFrames*8,pressContacts,gripContacts,sideThumbRatio:thumbSpan/show26ThumbSpan,largestThumbBendDegrees:largestThumbBend*180/Math.PI});
