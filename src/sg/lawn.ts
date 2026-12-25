import * as T from 'three'
import {Atlas,cellRange} from './atlas'
import {gardenDistricts} from './mapInk'
import {timeUniforms,sunlightFunctions} from './helios'
import {L,Optics,Uniforms,value} from './optics'

// Leaf blades are made from two actual triangles and a pointed tip. The
// patch scrolls in integer cells around the lens, anchored to world space.
// Both soil classification and altitude come from the same fields as terrain.
const vertex=timeUniforms+`
uniform sampler2D blockColour,heights,grass;
uniform vec4 blockBox;
uniform vec4 reliefBox;
uniform vec2 spacing;
varying vec3 pt;
varying vec3 green;
void main(){
 int id=gl_InstanceID;
 int w=int(spacing.y);
 vec2 cell=vec2(id%w,id/w)+floor(cameraPosition.xz/spacing.x)-spacing.y*.5;
 vec2 u=fract(cell*vec2(.0753,.0897));
 float r=hash21(u*10.163);
 vec2 d=vec2(r,hash21(u*11.1+5.77));
 vec2 xz=(cell+d)*spacing.x;
 vec2 uvr=(xz-blockBox.xy)*blockBox.zw;
 vec3 c=textureLod(blockColour,uvr,0.).rgb;
 float far=length(xz-cameraPosition.xz)/(spacing.x*spacing.y);
 if(c.g<.496||c.g>.832*c.r||c.r<.915||far>.49||max(abs(uvr.x-.5),abs(uvr.y-.5))>.48){
  gl_Position=vec4(2.,2.,2.,1.);
  pt=vec3(0.);green=vec3(.0);return;
 }
 float base=textureLod(heights,xz*reliefBox.zw+reliefBox.xy,0.).r;
 float t=position.y;
 float size=(.061+.072*d.y)*(.84+.48*smoothstep(.672,.762,c.g))*(1.-smoothstep(.18,.49,far));
 float wave=cos(clockTime*1.67+xz.x*.828+xz.y*.683)*(.22+rain*.389);
 float a=r*6.283;
 vec2 side=vec2(sin(a),cos(a));
 float fade=smoothstep(.09,.444,far);
 xz+=side*position.x*mix(.0073,.0044,fade)+vec2(side.y,-side.x)*size*t*t*(r-.35);
 xz+=vec2(size*wave*t*t,.021*t*wave);
 pt=vec3(xz.x,base+size*t-.024,xz.y);
 float dirt=fb(xz*.038)+fb(xz*.3)*.31;
 vec3 leaf=textureLod(grass,xz*.267+vec2(.19,-.12)*dirt,2.).rgb*vec3(.804,1.083,.76);
 green=leaf*leaf*(.36+.597*t)*(.721+.59*r)*(1.-wet*.29);
 gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*(pt-cameraPosition),1.);
}
`
const fragment=sunlightFunctions+`
varying vec3 pt;
varying vec3 green;
void main(){
 vec3 n=vec3(.0,1.,.0);
 vec3 v=normalize(cameraPosition-pt);
 vec3 lighting=hemi(n)+sunlight*max(0.,keyDir.y)*shadeAt(pt,n)+.28*lamp(pt,n,v,.8,.4);
 vec3 col=green*lighting;
 gl_FragColor=vec4(col,1.);
}
`
export class Lawn{
 private mesh:T.Mesh<T.InstancedBufferGeometry,T.ShaderMaterial>
 private elevation:T.DataTexture
 private x=Infinity
 private z=Infinity
 private covered=true
 constructor(private d:Optics,private atlas:Atlas,u:Uniforms){
  const map=atlas.height
  const f=new Uint16Array(map.v.length)
  for(let i=0;i<f.length;i++)f[i]=T.DataUtils.toHalfFloat(map.v[i]/32)
  const tex=this.elevation=new T.DataTexture(f,map.w,map.h,T.RedFormat,T.HalfFloatType)
  tex.magFilter=tex.minFilter=T.LinearFilter;tex.needsUpdate=true
  const relief=new T.Vector4((.5-map.x/map.step)/map.w,(.5-map.z/map.step)/map.h,1/(map.w*map.step),1/(map.h*map.step))
  const geo=new T.InstancedBufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute([-1,0,0,1,0,0,.7,.535,0,-.7,.535,0,0,1,0],3))
  geo.setIndex([0,1,2,2,3,0,2,4,3])
  const mat=new T.ShaderMaterial({uniforms:{...u,reliefBox:value(relief),heights:value(tex),spacing:value(new T.Vector2())},vertexShader:vertex,fragmentShader:fragment,side:T.DoubleSide})
  this.mesh=new T.Mesh(geo,mat);this.mesh.frustumCulled=false
  this.mesh.layers.set(L.ghost);this.mesh.renderOrder=48;d.scene.add(this.mesh)
 }
 update(){
  const d=this.d,mesh=this.mesh
  const amount=[0,0,166,244][d.quality]
  const u=mesh.material.uniforms
  const pos=d.camera.position,field=u.blockBox.value as T.Vector4
  mesh.visible=amount>0&&Math.abs((pos.x-field.x)*field.z-.5)<.457&&Math.abs((pos.z-field.y)*field.w-.5)<.457
  if(!mesh.visible)return
  // Only parks, natural cover and the mapped campus/resort masks can
  // produce a blade. Use a padded broad phase, retaining the full field
  // shader at boundaries instead of sampling a canvas back from the GPU.
  if(Math.abs(pos.x-this.x)>3||Math.abs(pos.z-this.z)>3){
   const x=this.x=pos.x,z=this.z=pos.z,reach=14
   this.covered=gardenDistricts.some(([l,a,r,b])=>x>=l-reach&&x<=r+reach&&z>=a-reach&&z<=b+reach)
   if(!this.covered)cellRange(x-reach,z-reach,x+reach,z+reach,key=>{
    if(this.covered)return
    const lots=this.atlas.cells.get(key)?.areas
    if(!lots)return
    for(const t of lots){
     if(t.kind<2||t.kind>4||t.right<x-reach||t.left>x+reach||t.top>z+reach||t.bottom<z-reach)continue
     this.covered=true;break
    }
   })
  }
  if(!this.covered||pos.y-this.atlas.height.y(pos.x,pos.z)>72){mesh.visible=false;return}
  u.spacing.value.set(d.quality===3?.067:.076,amount)
  mesh.geometry.instanceCount=amount*amount
 }
 dispose(){this.elevation.dispose();this.mesh.material.dispose();this.mesh.geometry.dispose();this.d.scene.remove(this.mesh)}
}
