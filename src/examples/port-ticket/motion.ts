// Weak perspective for a stiff pass. Sign of the horizontal basis
// chooses the printed side, with a two-pixel paper edge at grazing angles.
function smooth(frame:number,start:number,end:number){
  const u=Math.max(0,Math.min(1,(frame-start)/(end-start)));
  return u*u*(3-2*u);
}

export function ticketPose(t:number) {
  const f=t*24;
  const rise=1-Math.min(1,f/27), leave=Math.max(0,(f-78)/17);
  const turn=smooth(f,0,16), settle=smooth(f,16,27);
  const yaw=2.94*(1-turn)+.202*turn*(1-settle)-1.37*leave*leave;
  const roll=-.078-.59*rise*rise+.29*Math.sin(turn*Math.PI)*(1-turn)+.83*leave*leave;
  const pitch=.47*rise-.14*Math.sin(turn*Math.PI)+.26*leave;
  const scale=1-.44*rise*rise-.3*leave*leave;
  return {
    x:640-616*rise*rise+832*leave*leave,
    y:360+316*rise*rise-111*Math.sin(turn*Math.PI/2)*(1-settle)-349*leave*leave,
    width:Math.max(.004,Math.abs(Math.cos(yaw)))*scale,height:Math.cos(pitch)*scale,
    roll,skew:.24*Math.sin(yaw),back:Math.cos(yaw)<0,
    shadow:1+rise+leave*leave,
  };
}
