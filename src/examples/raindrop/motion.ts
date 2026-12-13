import {tween,clamp,mix} from '../../core/time';
import {eventFrames} from '../event-frames';
import {raindropSettings} from './settings';

export const glass=826;
export const dropEvents=eventFrames(raindropSettings,{
 notice:4,crouch:12,launch:17,stick:32,squash:36,hold:44,peel:55,snap:77,land:95,settle:108
});
export const peelDelay=0;

export function dropPose(time:number,delay=peelDelay){
 if(!Number.isInteger(delay)||delay<0||delay>6)throw new RangeError('Peel delay outside 0–6');
 const f=time*raindropSettings.fps;
 const {notice,crouch,launch,stick,squash,hold,peel,snap,land,settle}=dropEvents;
 const s=(a:number,b:number)=>tween(f,a,b),pulse=(a:number,b:number,c:number)=>s(a,b)-s(b,c);
 const ready=pulse(notice,crouch,launch),jump=clamp((f-launch)/(stick-launch));
 const loose=clamp((f-snap)/(land-snap));
 const pressure=.74*s(stick,stick+3)+.26*pulse(stick,squash,hold);
 const peelStart=peel+delay;
 const pull=s(peelStart,snap);
 const squeeze=pressure*(1-pull);
 const anchored=f>=stick&&f<=snap;
 const rebound=pulse(snap,snap+3,snap+9);
 const landing=pulse(land-1,land+3,land+8)-.25*pulse(land+3,land+8,settle);
 const speed=pulse(crouch,launch+2,stick);
 const leaf=545+13*ready+12*landing-10*pulse(launch-1,launch+4,launch+10);
 const rx=78+29*ready+17*speed-27*squeeze-8*pull+20*rebound+29*landing+8*Math.sin(loose*Math.PI);
 const ry=77-23*ready-11*speed+26*squeeze+5*pull-19*rebound-25*landing-6*Math.sin(loose*Math.PI);
 const travel=jump*(1.17-.17*jump);
 const x=f<stick?mix(355,glass-78,travel)-17*ready:
    glass-rx-146*pull-(glass-70-146-384)*(1-(1-loose)**1.85)+8*rebound+(rx-70)*s(snap+5,land);
 const apex=309;
 const y=f<=launch ? leaf-ry : f<stick ? mix(545-77+11*tween(launch,crouch,launch+2)-10*tween(launch,launch-1,launch+4),apex,jump)-113*4*jump*(1-jump) :
    f<snap ? apex+24*pull : f<land ? mix(apex+24,545-82+37*tween(land,land-1,land+3),loose)-73*4*loose*(1-loose):leaf-ry;
 const tipX=anchored?glass:x+rx+146*pull*(1-s(snap,snap+3));
 const tipY=anchored?apex:mix(y,apex,pull*(1-s(snap,snap+3)));
 const neck=clamp(1-(1-pull)**2);
 const seam=pressure*ry*.61*(1-neck)+3*pull*(1-s(snap,snap+2));
 const look=s(0,notice)-1.35*s(hold+4,peelStart+4)+1.35*s(land+3,settle);
 const shut=pulse(stick-1,stick+2,hold-1)+pulse(snap-8,snap-2,snap+4)+pulse(land-1,land+2,settle-3);
 const smile=s(0,crouch)-s(stick-3,stick)+s(settle-5,settle+3);
 const snailResponse=pulse(stick,stick+5,hold+6)+pulse(snap,snap+5,land);
 return {f,x,y,rx,ry,leaf,pressure:squeeze,tipX,tipY,seam,anchored,stretch:pull*(1-s(snap,snap+4)),
   ready,landing,look,shut,smile,snailResponse,cam:s(notice,stick+6)-s(snap,settle)};
}
export type DropPose=ReturnType<typeof dropPose>;
