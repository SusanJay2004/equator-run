import * as T from 'three'
import {L} from './sg/optics'

// World-space particles rendered as soft lens-facing splashes. Locations
// come from picture time rather than a random generator or the frame rate.
export function softMist(count:number,warm=false){
 const o=new T.InstancedMesh(new T.PlaneGeometry(1,1),new T.ShaderMaterial({
  uniforms:{tint:{value:warm?new T.Vector4(.986,.893,.79,.43):new T.Vector4(.866,.97,1.,.546)}},
  vertexShader:`varying vec3 vPt;
   void main(){
    vec4 eye=modelViewMatrix*instanceMatrix[3];
    float scale=length(instanceMatrix[0].xyz);
    vPt=vec3(uv*2.-1.,sin(instanceMatrix[3].x*8.535+instanceMatrix[3].z*7.45));
    eye.xy+=position.xy*scale;
    gl_Position=projectionMatrix*eye;
   }`,
  fragmentShader:`varying vec3 vPt;uniform vec4 tint;
   void main(){
    vec2 p=vPt.xy;
    float edge=length(p)+.064*sin(p.x*19.+6.2*vPt.z)*cos(p.y*17.);
    gl_FragColor=vec4(tint.rgb,(1.-smoothstep(.037,.99,edge))*tint.a*(.82+.18*vPt.z));
   }`,
  transparent:true,depthWrite:false
 }),count)
 o.frustumCulled=false;o.layers.set(L.ghost);o.renderOrder=5
 return o
}
