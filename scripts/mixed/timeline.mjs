// Half-open project and source ranges. The movie has one uninterrupted video
// input and no edit at frame 72 in that input.
export const project = {width:1280,height:720,fps:24,durationInFrames:288};
const cut=(timelineIn,timelineOut)=>({timelineIn,timelineOut,sourceIn:0,sourceOut:timelineOut-timelineIn,
  sourceFps:24,speed:1,crop:'none',convert:'sourceIn + timeline frame - timelineIn (CFR)'});
export const tracks = {
  plate:{...cut(0,168),input:'source/coast.mp4',proxy:'proxy/coast.mp4',fit:'contain',sound:'muted'},
  ticket:{...cut(72,168),input:'src/examples/port-ticket/scene.ts',composite:'transparent'},
  top:{...cut(168,264),input:'live geometry or RGBA PNGs',composite:'straight sRGB over sRGB'},
  title:{...cut(264,288),input:'Remotion type and fade'},
  mix:{...cut(0,288),input:'stems/master.wav',channels:2,rate:48000},
};
export const imageName=frame=>String(frame).padStart(3,'0')+'.png';
