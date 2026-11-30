import {Container, Filter, GlProgram, Rectangle, UniformGroup, defaultFilterVert} from 'pixi.js';
import {roomEye} from './room-perspective';
import type {RoomLens} from './room-camera';

// A camera pan about the pinhole reprojects the entire live image by the same
// homography. An overscanned vector pass supplies the rays outside the viewport.
const fragment = `
in vec2 vTextureCoord;
out vec4 finalColor;
uniform sampler2D uTexture;
uniform vec4 uInputSize;
uniform vec4 uOutputFrame;
uniform vec3 uLens;
uniform vec2 uRotation;
void main() {
    vec2 pixel = vTextureCoord * uInputSize.xy + uOutputFrame.xy;
    vec2 relative = pixel - uLens.xy;
    float w = uRotation.x - uRotation.y * relative.x / uLens.z;
    vec2 source = uLens.xy + vec2(uRotation.x * relative.x + uRotation.y * uLens.z, relative.y) / w;
    finalColor = texture(uTexture, (source - uOutputFrame.xy) * uInputSize.zw);
}
`;

export const cameraOverscan=80;

export function attachRoomPan(scene:Container,overscan=cameraOverscan) {
  const uniforms=new UniformGroup({
    uLens:{type:'vec3<f32>',value:new Float32Array([roomEye[0],roomEye[1],880])},
    uRotation:{type:'vec2<f32>',value:new Float32Array([1,0])},
  });
  const filter=new Filter({glProgram:GlProgram.from({vertex:defaultFilterVert,fragment,preferredFragmentPrecision:'highp',name:'bookbinder-camera-pan'}),
    resources:{panUniforms:uniforms},clipToViewport:false,antialias:'inherit',resolution:1.5});
  scene.filterArea=new Rectangle(-overscan,-overscan,960+2*overscan,540+2*overscan);
  scene.filters=[filter];
  scene.once('destroyed',()=>filter.destroy());
  return ({focal,yaw}:RoomLens)=>{
    uniforms.uniforms.uLens[2]=focal;
    uniforms.uniforms.uRotation[0]=Math.cos(yaw);
    uniforms.uniforms.uRotation[1]=Math.sin(yaw);
  };
}
