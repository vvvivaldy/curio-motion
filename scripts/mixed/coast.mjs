// Self-contained Canvas drawing executed once per SOURCE frame in a headless tab.
// This technical video is generated separately from the ticket and the edit.
export function coastFrame(frame) {
  const c=document.querySelector('canvas').getContext('2d',{willReadFrequently:true});
  const {sin,cos,PI,abs,pow}=Math, t=frame/24;
  const seed=i=>{const a=sin(274.32*i+.99)*3197;return a-Math.floor(a);};
  const fill=(x,y,w,h,color)=>{c.fillStyle=color;c.fillRect(x,y,w,h);};
  const poly=(color,...points)=>{
    c.fillStyle=color;c.beginPath();
    for(let i=0;i<points.length;i+=2)c.lineTo(points[i],points[i+1]);
    c.closePath();c.fill();
  };
  const disc=(x,y,r,color)=>{
    c.beginPath();c.arc(x,y,r,0,2*PI);c.fillStyle=color;c.fill();
  };
  function fade(y,h,...colors) {
    const g=c.createLinearGradient(0,y,0,y+h);
    colors.forEach((color,i)=>g.addColorStop(i/(colors.length-1),color));
    return g;
  }
  function bloom(x,y,r,color) {
    const g=c.createRadialGradient(x,y,0,x,y,r);
    g.addColorStop(0,color);g.addColorStop(1,'#ff924000');disc(x,y,r,g);
  }
  const sun=469-5*t;
  fill(0,0,1280,435,fade(0,435,'#152e49','#785674','#e67c67','#ffba69','#ffdf9d'));
  for(let i=0;i<88;i++){
    const x=seed(i+174)*1380-t*2,y=seed(1200+i)*183;
    disc(x,y,i%9?.8:1.7,'#ffe5c999');
  }
  bloom(sun,273,334,'#ff9b50bc');
  disc(sun,273,89,fade(180,180,'#ffffd5','#ffe392','#ffb65a'));
  for(let i=0;i<26;i++){
    const x=seed(88+i)*1650-188-12*t,y=95+seed(101+i)*201,w=40+seed(i)*225;
    poly(i%2?'#ffd7a839':'#d66b6b42',x,y,x+w*.75,y-4,x+w,y-4,x+w*.28,y+3);
  }
  for(let j=0;j<3;j++){
    const offset=t*(8+6*j);
    const land=[-10,435];
    for(let i=-3;i<56;i++){
      const x=32*i;
      const depth=63+45*cos(x/142+j*.7)+27*cos(x/81+j);
      land.push(x-offset,382-(1-.33*j)*depth-28*seed(i+j*413)+j*9);
    }
    poly(['#aa6271','#754d65','#3d425a'][j],...land,1360,440);
  }
  const jetty=985-t*37;
  c.save();c.translate(jetty,0);
  poly('#212f47',-258,438,-221,415,-123,406,-49,375,21,380,75,401,190,419,249,439);
  for(let i=0;i<6;i++){
    const x=44+i*16,y=395+i*3;
    poly('#273049',x,y+16,x,y,x+7,y-5,x+14,y,x+14,y+16);
    fill(x+3,y+2,3,4,'#ffd884');
  }
  poly('#2a324b',-30,389,-15,209,15,209,30,389);
  poly('#fea16d',-29,381,-15,210,-2,210,-7,381);
  for (const y of [243,303,363]) {
    const a=15+(y-210)*.08;
    poly('#ac423e',-a,y,-4,y,-5,y+23,-a-2,y+23);
    poly('#572b40',-4,y,a,y,a+2,y+23,-5,y+23);
  }
  fill(-32,203,64,9,'#1f2d41');fill(-19,176,38,29,'#1f2d41');
  poly('#232f46',-26,176,0,155,26,176);
  fill(-1,141,2,22,'#202d40');fill(-15,179,30,19,'#ffdd89');
  for(let i=-4;i<=4;i++)fill(i*7,190,2,17,'#172640');
  fill(-29,190,58,2,'#172640');
  const lens=.5+.5*cos(2*PI*(t-.75)/3.1);
  const beam=c.createLinearGradient(0,187,-490*lens-1,187);
  beam.addColorStop(0,'#fffab776');beam.addColorStop(1,'#ffe09d00');
  poly(beam,-6,181,-490*lens-6,138,-475*lens-6,244,-6,195);
  bloom(0,188,59+86*lens,'#ffb955cc');disc(-2,187,5+4*lens,'#fffada');
  c.restore();
  fill(0,431,1280,300,fade(431,280,'#d17d5e','#546374','#164456','#121d37'));
  for(let i=0;i<530;i++){
    const y=pow(seed(i+500),1.72);
    const x=((seed(i+52)*1580+1580-t*(22+22*y)+6*cos(t*2+i))%1580)-160;
    const fx=abs(x+19-sun)<(60+y*135)*seed(i+780);
    const lit=abs(x-jetty)<(16+y*65)*seed(i+68);
    fill(x,432+y*230,3+seed(i+811)*(33+y*72),1+y*2.2,
      fx||lit?'#ffdc8fca':i%2?'#ebaea067':'#231f443e');
  }
  // Three gulls bank above the light.
  for(const [dx,dy,k] of [[0,0,1],[46,-22,.8],[92,2,.65]]) {
    const x=303+dx+60*t,y=153+dy+10*cos(t*1.2+dx/120),a=7*sin(t*3.4+dx/100);
    c.save();c.translate(x,y);c.scale(k,k);
    poly('#302842',-24,-7-a,-7,-5-a*.4,0,0,12,-5-a*.4,24,-4-a,11,-2,0,4,-9,-2);
    c.restore();
  }
  for(let i=0;i<14;i++) {
    const x=i*211-(t*201)%211;
    fill(x-9,600,18,90,'#101d30');
    fill(x-10,598,20,3,'#e4845a');
  }
  fill(0,601,1280,12,'#13233b');fill(0,601,1280,2,'#fba166');
  fill(0,628,1280,5,'#172338');fill(0,673,1280,47,'#0a1324');
  fill(0,673,1280,5,'#59384a');
  for(let i=0;i<3;i++){
    const x=i*1180+120-t*241;
    c.save();c.translate(x,0);
    poly('#0b192b',-21,686,-8,218,9,218,21,686);
    fill(-24,629,49,46,'#0c1727');fill(-16,267,32,19,'#152137');
    fill(-12,262,24,3,'#d07349');fill(-33,209,66,58,'#131832');
    poly('#131832',-49,209,-13,175,-4,173,0,151,4,173,13,175,49,209);
    fill(-27,214,54,44,'#ffb653');fill(-21,214,42,40,'#ffe299');
    bloom(0,237,122,'#ff994e96');fill(-13,214,3,43,'#804039');fill(11,214,3,43,'#804039');
    c.restore();
  }
  // Unobstructed high-contrast head slate, eight LSB-first cells at x=123+15i.
  fill(38,34,222,52,'#0a1725ed');
  fill(39,35,4,50,frame===72?'#ffffff':'#f29e5f');
  c.fillStyle='#ffdfac';c.font='bold 26px monospace';c.textBaseline='middle';
  c.fillText(String(frame).padStart(3,'0'),56,62);
  for(let i=0;i<8;i++) fill(117+15*i,51,12,19,frame>>i&1?'#ffffff':'#283c51');
  fill(241,51,11,19,frame===72?'#ffffff':'#a24b34');
  return c.canvas.toDataURL().split(',')[1];
}
