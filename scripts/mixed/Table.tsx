import {useLayoutEffect,useRef} from 'react';
import {AbsoluteFill} from 'remotion';
import {cameraAt,screenPoint,type CameraMove} from './camera';

// Soft window in the distance. Its geometry is static, only its parallax
// changes. Blur a small vector pass once instead of filtering every frame.
function Window({shift,floor}:{shift:number;floor:number}) {
  const ref=useRef<HTMLCanvasElement>(null);
  useLayoutEffect(()=>{
    const out=ref.current!,source=document.createElement('canvas');
    source.width=out.width;source.height=out.height;
    const c=source.getContext('2d',{willReadFrequently:true})!;
    c.scale(.5,.5);c.translate(640,120);
    const sky=c.createLinearGradient(0,-120,0,420);
    sky.addColorStop(0,'#3d3658');sky.addColorStop(.51,'#d26550');
    sky.addColorStop(.72,'#ffc075');sky.addColorStop(1,'#2e6675');
    c.fillStyle=sky;c.fillRect(-640,-120,2680,540);
    c.beginPath();c.fillStyle='#ffeda7';c.arc(214,212,80,0,2*Math.PI);c.fill();
    c.fillStyle='#262742';
    c.fill(new Path2D('M-520 380L-300 274L-140 343L31 219L240 330L539 257L721 342L983 234L1271 319L1550 271L1880 380V440H-520Z'));
    c.fillStyle='#172437';
    for(const x of [-374,17,396,818,1198,1596])c.fillRect(x,-110,63,540);
    c.fillStyle='#1a202d';c.fillRect(-600,363,2500,74);
    const ctx=out.getContext('2d',{willReadFrequently:true})!;
    ctx.clearRect(0,0,out.width,out.height);
    ctx.filter='blur(6.5px)';ctx.drawImage(source,0,0);
  },[]);
  return <canvas width={1340} height={270} ref={ref}
    style={{width:2680,height:540,position:'absolute',top:floor-530,left:shift-640}}/>;
}

export function Table({frame,move}:{frame:number;move:CameraMove}) {
  const lens=cameraAt(frame,move);
  const point=(x:number,z:number)=>screenPoint(lens,[x,0,z]).join(',');
  const polar=(angle:number,r:number)=>point(Math.sin(angle)*r,Math.cos(angle)*r);
  const ticks=Array.from({length:72},(_,i)=>{
    const a=i*Math.PI/36;
    return 'M'+polar(a,i%6?2.32:2.18)+'L'+polar(a,2.44);
  }).join(' ');
  const floor=screenPoint(lens,[0,0,0])[1]-175;
  const shift=420*lens.angle;
  return <AbsoluteFill style={{background:'linear-gradient(150deg,#3c2945 8%,#1e3044 64%,#071723)'}}>
    <Window shift={shift} floor={floor}/>
    <svg style={{position:'absolute'}} viewBox="0 0 1280 720" width="1280" height="720">
      <defs>
        <linearGradient id="wood" x2="12%" y2="100%">
          <stop stopColor="#4c8184"/><stop offset=".08" stopColor="#285461"/>
          <stop offset=".4" stopColor="#1d4655"/><stop offset="1" stopColor="#0a2637"/>
        </linearGradient>
        <radialGradient id="beam">
          <stop stopColor="#ffa35e" stopOpacity=".82"/><stop offset="1" stopColor="#cf7064" stopOpacity="0"/>
        </radialGradient>
      </defs>
      <g transform={`translate(${shift},${floor-410})`}>
        {Array.from({length:56},(_,i)=>{
          const x=-420+i*38,y=311+51*Math.sin(89*i);
          return <g key={i}>
            <circle cx={x} cy={y} r={32} fill="url(#beam)" opacity=".7"/>
            <circle cx={x} cy={y} r={5+i%5*1.8} fill={i%3?'#ffe9a3':'#93cdd4'} opacity={.18+i%4*.11}/>
          </g>;
        })}
      </g>
      <rect x="0" y={floor-4} width="1280" height="6" fill="#bb7855"/>
      <rect x="0" y={floor} width="1280" height="440" fill="url(#wood)"/>
      <ellipse cx={220+shift} cy={floor} rx="485" ry="340" fill="url(#beam)" opacity=".55"/>
      <g fill="none" stroke="#ffc571">
        {[.7,2.095,2.12,2.51,2.6].map((r,i)=>
          <polygon key={i} points={Array.from({length:144},(_,j)=>polar(j*Math.PI/72,r)).join(' ')}
            strokeWidth={i===4?4:1.8} opacity={i===0?.32:.57}/>)}
        <path d={ticks} strokeWidth="2" opacity=".8"/>
        {Array.from({length:8},(_,i)=>{
          const a=i*Math.PI/4;
          return <path key={i} d={`M${polar(a,.24)} L${polar(a+.14,.9)} L${polar(a,i%2?1.56:2)}
            L${polar(a-.14,.9)} Z`} opacity=".4" fill="#ffdf88" fillOpacity=".12"/>;
        })}
      </g>
      <ellipse cx={640} cy={floor+176} rx="16" ry="4.5" fill="#041723" opacity=".77"/>
    </svg>
  </AbsoluteFill>;
}
