import {Container,Graphics} from 'pixi.js';

// Original single-case lettering. Units are 1/100 cap height. Drawing the
// print as paths keeps even a tilted stub independent of installed fonts.
const widths:Record<string,number>={' ':32,'•':24,':':18,'1':54,'4':78,'9':72,'0':72,
  'П':84,'О':82,'Р':75,'Т':80,'М':105,'А':87,'Я':84,'К':84,'У':84,'Д':90};

function glyph(g:Graphics,char:string,color:number) {
  const polygon=(...p:number[])=>g.poly(p).fill(color);
  const rect=(x:number,y:number,w:number,h:number)=>g.rect(x,y,w,h).fill(color);
  const stem=(x:number)=>{rect(x,0,18,100);rect(x-8,0,34,7);rect(x-8,93,34,7);};
  switch (char) {
    case ' ':break;
    case '•':g.circle(12,50,12).fill(color);break;
    case ':':g.circle(9,32,8).circle(9,78,8).fill(color);break;
    case 'П':stem(8);stem(58);rect(0,0,84,9);break;
    case 'О':case '0': {
      const r=widths[char]/2;
      g.ellipse(r,50,r,51).fill(color).ellipse(r,50,r-19,43).cut();
      break;
    }
    case 'Р':
      stem(8);
      g.moveTo(23,0).lineTo(38,0).bezierCurveTo(89,0,87,57,39,57).lineTo(23,57).closePath()
        .fill(color).moveTo(26,8).lineTo(35,8).bezierCurveTo(62,8,62,49,36,49).lineTo(26,49).closePath().cut();
      break;
    case 'Т':stem(31);rect(0,0,80,9);
      polygon(0,0,14,0,6,25,0,25);polygon(66,0,80,0,80,25,74,25);break;
    case 'М':
      stem(79);rect(8,0,9,98);rect(0,0,26,7);rect(0,93,27,7);
      polygon(10,0,30,0,56,68,81,0,91,0,52,100,46,100);break;
    case 'А':
      polygon(5,99,42,0,49,0,81,99,61,99,39,27,14,99);
      rect(0,93,28,7);rect(53,93,34,7);rect(21,62,42,8);break;
    case 'Я':
      stem(58);
      g.moveTo(62,0).lineTo(40,0).bezierCurveTo(-7,0,-7,54,39,54).lineTo(62,54).closePath()
        .fill(color).moveTo(58,8).lineTo(46,8).bezierCurveTo(18,8,18,46,46,46).lineTo(58,46).closePath().cut();
      polygon(32,48,52,48,25,100,1,100,1,93,8,93);break;
    case 'К':
      stem(8);polygon(21,53,67,0,79,0,43,43,78,94,83,94,83,100,59,100,29,55,21,65);
      rect(55,0,29,7);break;
    case 'Д':
      polygon(6,92,20,51,23,0,76,0,76,94,58,94,58,8,32,8,29,54,16,92);
      rect(0,91,90,9);rect(0,99,10,15);rect(80,99,10,15);rect(15,0,68,7);break;
    case 'У':
      polygon(5,4,26,4,52,56,73,3,82,3,48,85,40,80,43,72);
      rect(0,0,33,7);rect(57,0,27,7);
      g.moveTo(48,84).quadraticCurveTo(39,109,12,98).lineTo(12,83)
        .quadraticCurveTo(32,97,41,78).closePath().fill(color);break;
    case '1':
      polygon(0,16,32,0,38,0,38,98,20,98,20,18,3,24);rect(4,93,50,7);break;
    case '4':
      polygon(0,65,47,0,62,0,62,100,45,100,45,18,11,64,76,64,76,74,0,74);break;
    case '9':
      g.ellipse(35,32,33,33).fill(color).ellipse(35,32,15,25).cut();
      g.moveTo(48,17).bezierCurveTo(60,59,41,90,11,95).lineTo(13,101)
        .bezierCurveTo(59,97,85,54,61,11).closePath().fill(color);break;
    default:throw Error('Missing ticket glyph '+char);
  }
}

export function lettering(root:Container,text:string,x:number,y:number,height:number,color:number,spacing=8) {
  const line=root.addChild(new Container());
  line.scale.set(height/100);
  line.position.set(x,y);
  let offset=0;
  for (const char of text) {
    const press=line.addChild(new Graphics());
    glyph(press,char,color);
    press.x=offset;
    offset+=widths[char]+spacing;
  }
  line.pivot.set((offset-spacing)/2,50);
}
