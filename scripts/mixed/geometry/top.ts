import * as T from 'three';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';
import {cameraAt,screenPoint,type CameraMove,type Position} from '../camera';
import {sticker} from './sticker';

function turnings(body:T.Group) {
  const brass=new T.MeshStandardMaterial({color:0xeaa150,metalness:.82,roughness:.23});
  const iron=new T.MeshStandardMaterial({color:0x432125,metalness:.48,roughness:.38});
  const paint=(color:number)=>new T.MeshPhysicalMaterial({color,roughness:.32,metalness:.09,
    clearcoat:.67,clearcoatRoughness:.19});
  const sea=paint(0x056779), scarlet=paint(0xbb2b1b),cream=paint(0xffdb8b);
  const dark=paint(0x062939);
  function lathe(material:T.Material,...pairs:number[]) {
    const profile:T.Vector2[]=[];
    for(let i=0;i<pairs.length;i+=2)profile.push(new T.Vector2(pairs[i],pairs[i+1]));
    const mesh=new T.Mesh(new T.LatheGeometry(profile,96),material);
    mesh.castShadow=true;
    body.add(mesh);
  }
  function ring(y:number,r:number,tube:number,material:T.Material=brass) {
    const rim=new T.Mesh(new T.TorusGeometry(r,tube,12,96),material);
    rim.position.y=y;rim.rotation.x=Math.PI/2;rim.castShadow=true;body.add(rim);
  }
  lathe(brass,0,0,.022,.002,.045,.019,.065,.055,.16,.317,.16,.38,0,.38);
  lathe(iron,0,.285,.176,.298,.21,.368,.18,.42,0,.42);
  lathe(sea,.154,.35,.227,.442,.406,.547,.88,.805,1.29,1.078,1.452,1.245,1.53,1.399,1.55,1.5);
  ring(.406,.202,.038);ring(.599,.49,.026,cream);
  ring(.97,1.118,.022);ring(1.015,1.19,.012);
  ring(1.243,1.443,.046,cream);ring(1.32,1.484,.029,scarlet);
  ring(1.445,1.535,.05);
  lathe(dark,1.548,1.42,1.55,1.48,1.55,2.27,1.532,2.317);
  sticker(body);
  ring(2.303,1.54,.053);
  lathe(scarlet,1.53,2.3,1.496,2.419,1.39,2.541,1.24,2.651,.985,2.769,
    .64,2.852,.41,2.883,.25,2.9,0,2.91);
  ring(2.49,1.427,.033,cream);ring(2.565,1.34,.045,cream);ring(2.733,1.071,.02);
  ring(2.856,.584,.025);ring(2.886,.42,.038,dark);
  lathe(brass,0,2.85,.35,2.89,.366,2.944,.338,2.99,.219,3.014,.163,3.08,
    .13,3.2,.131,3.456,.227,3.474,0,3.474);
  ring(3.069,.182,.016,iron);ring(3.34,.137,.021);
  lathe(scarlet,0,3.42,.194,3.42,.255,3.48,.278,3.561,.251,3.671,.191,3.725,.066,3.748,0,3.75);
  ring(3.56,.273,.018);ring(3.737,.117,.017);
}

const anchors:Position[]=[[0,0,0],[-1,0,2.1],[.7,.3,-2.1],[1.2,2.1,1],[-.7,3.6,-2]];

export function makeTop(canvas:HTMLCanvasElement) {
  const scene=new T.Scene(),orbit=new T.Group(),lean=new T.Group(),body=new T.Group();
  scene.add(orbit);orbit.add(lean);lean.add(body);
  const camera=new T.PerspectiveCamera(33,1280/720,.05,55);
  const renderer=new T.WebGLRenderer({canvas,alpha:true,antialias:true,preserveDrawingBuffer:true});
  renderer.setPixelRatio(1);renderer.setSize(1280,720,false);
  renderer.setClearColor(0,0);renderer.outputColorSpace=T.SRGBColorSpace;
  renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1;
  renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFShadowMap;
  const gl=renderer.getContext(),debug=gl.getExtension('WEBGL_debug_renderer_info');
  const device=String(gl.getParameter(debug?.UNMASKED_RENDERER_WEBGL??gl.RENDERER));
  const pmrem=new T.PMREMGenerator(renderer),room=new RoomEnvironment();
  const env=pmrem.fromScene(room,.022,.1,100,{size:128});
  room.dispose();pmrem.dispose();
  scene.environment=env.texture;scene.environmentIntensity=.68;
  const key=new T.DirectionalLight(0xffd28f,3.2);
  key.position.set(-4,8,4);
  key.castShadow=true;key.shadow.mapSize.set(768,768);
  Object.assign(key.shadow.camera,{left:-4,right:4,top:4,bottom:-4,near:.5,far:19});
  key.shadow.camera.updateProjectionMatrix();
  key.shadow.radius=5;key.shadow.bias=-.0005;
  const rim=new T.DirectionalLight(0xffb36f,2.8);rim.position.set(2,3,-4);
  const windowLight=new T.DirectionalLight(0x95e3ff,1.1);windowLight.position.set(4,3,3);
  scene.add(key,rim,windowLight,new T.HemisphereLight(0xffe3d2,0x5779a5,.59));
  const floor=new T.Mesh(new T.PlaneGeometry(80,80),new T.ShadowMaterial({color:0x081227,opacity:.6}));
  floor.rotation.x=-Math.PI/2;floor.receiveShadow=true;scene.add(floor);
  turnings(body);
  return {
    device,
    draw(frame:number,move:CameraMove) {
      const lens=cameraAt(frame,move);
      camera.position.set(...lens.eye);camera.lookAt(0,lens.aim,0);
      camera.fov=lens.fov;camera.updateProjectionMatrix();camera.updateMatrixWorld();
      // Two coupled rotations about the fixed brass tip. Spin loses speed
      // linearly while the axis leans further and precesses more quickly.
      const s=frame/24;
      orbit.rotation.y=2*Math.PI*(.18*s+.013*s*s);
      lean.rotation.z=.051+.112*(frame/95)**2;
      body.rotation.y=2*Math.PI*(1.95*s-.186*s*s);
      renderer.render(scene,camera);
      if (gl.isContextLost()) throw Error('Top lost its WebGL context');
      let error=0;
      for(const position of anchors){
        const v=new T.Vector3(...position).project(camera);
        const p=screenPoint(lens,position);
        error=Math.max(error,Math.hypot((v.x+1)*640-p[0],(1-v.y)*360-p[1]));
      }
      if(error>1e-6 || !Number.isFinite(error)) throw Error('Projection drift (px) '+error);
      return error;
    },
    dispose(){
      const materials=new Set<T.Material>();
      scene.traverse(child=>{
        if(child instanceof T.Mesh){
          child.geometry.dispose();
          for(const m of Array.isArray(child.material)?child.material:[child.material]) materials.add(m);
        }
      });
      for(const m of materials)m.dispose();
      key.shadow.dispose();env.dispose();renderer.dispose();renderer.forceContextLoss();
    },
  };
}
