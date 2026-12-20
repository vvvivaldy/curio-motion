import {BufferGeometry,Float32BufferAttribute,Mesh,MeshStandardMaterial,type Group} from 'three';

// A curved decal on the FAR half of the cylinder. Sample the artwork on
// narrow strips at slightly different radii. Actual surfaces take part in
// lighting, occlusion, spin and perspective. No image or billboard is used.
export function sticker(body:Group) {
  let index=0;
  function strip(color:number,left:number,right:number,limits:(x:number)=>[number,number]) {
    const vertices:number[]=[],triangles:number[]=[];
    const radius=1.55+.003*(++index);
    const n=Math.ceil(60*(right-left))+1;
    for(let i=0;i<=n;i++){
      const x=left+(right-left)*i/n;
      const angle=Math.PI+x/1.55;
      for(const y of limits(x)) vertices.push(radius*Math.sin(angle),1.88+y,radius*Math.cos(angle));
      const j=2*i;
      if(i) triangles.push(j-2,j,j-1,j-1,j,j+1);
    }
    const g=new BufferGeometry();
    g.setAttribute('position',new Float32BufferAttribute(vertices,3));
    g.setIndex(triangles);g.computeVertexNormals();
    body.add(new Mesh(g,new MeshStandardMaterial({color,metalness:.06,roughness:.47})));
  }
  const gold=0xffd479,red=0xd02f19,cream=0xffedb5;
  const circle=(color:number,r:number)=>strip(color,-r,r,x=>{
    const h=Math.sqrt(Math.max(0,r*r-x*x));
    return [-h,h];
  });
  circle(gold,.356);circle(cream,.33);circle(red,.285);
  strip(cream,-.105,.105,x=>[-.139,.093-Math.max(0,Math.abs(x)-.054)*4.5]);
  strip(cream,-.092,.092,x=>[.113,.19-Math.abs(x)*.81]);
  strip(cream,-.224,-.084,x=>[.053+x*.12,.053-x*.12]);
  strip(cream,.084,.224,x=>[.053-x*.12,.053+x*.12]);
  strip(red,-.079,.079,()=>[-.066,-.021]);
  strip(cream,-.138,.138,()=>[-.181,-.16]);
}
