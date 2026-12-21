import * as T from 'three'
import {Batch,S} from './geometry'
import {abs,cos,dist2,sin,smooth,TAU,type P} from './math'
import {clubFacing,tavern} from './riverPlan'
import {FX,type Display} from './render'
import {clubOpen} from './clubCrowd'

const vertex=`
varying vec3 localCoord;
varying vec3 stream;
varying vec3 radial;
varying vec3 axis;
varying vec3 world;
void main(){
 mat4 tx=modelMatrix*instanceMatrix;
 vec4 p=tx*vec4(position,1.);
 gl_Position=projectionMatrix*viewMatrix*p;
 localCoord=position;
 stream=instanceColor;
 radial=mat3(tx)*vec3(normal.x,0.,normal.z);
 axis=normalize(mat3(tx)*vec3(0.,1.,0.));
 world=p.xyz;
}
`
const haze=`
uniform vec4 uClub;
varying vec3 localCoord,stream,radial,axis,world;
void main(){
 vec3 toEye=cameraPosition-world;
 float range=length(toEye);
 vec3 v=toEye/range;
 float along=clamp(-localCoord.y,.0,1.);
 vec3 n=normalize(normalize(radial)+axis*.137);
 float incidence=max(.0,dot(n,v));
 float thickness=pow(incidence,.58);
 float fog=1.-smoothstep(.11,1.096,along);
 float lens=pow(1.-along,17.);
 float energy=(.68+.31*uClub.z+.32*uClub.w)*smoothstep(.08,1.2,range);
 float beam=(.087+.189*fog+.527*lens)*thickness*(1.-smoothstep(.82,1.,along));
 float core=1.-smoothstep(.0,.119,along);
 vec3 glow=stream*(.69+.37*fog)+vec3(.21,.16,.27)*core;
 gl_FragColor=vec4(glow,energy*beam);
}
`
const spot=`
uniform vec4 uClub;
varying vec3 localCoord,stream;
void main(){
 float r=length(localCoord.xz);
 float halo=1.-smoothstep(.09,.98,r);
 float contact=.318*halo+.521*pow(max(0.,1.-r),3.);
 float ring=(1.-smoothstep(0.,.037,abs(r-.667)))*.113;
 gl_FragColor=vec4(stream,(contact+ring)*(.62+.137*uClub.w)*(.31+.71*uClub.z));
}
`
const count=12
const down=new T.Vector3(0,-1,0)
const colours=[0xff256e,0x54d9ff,0xa461ff,0xf79039,0x3be4ec,0xff4fc5,0xdac7ff]
const ink=[0x12132b,0x232a36,0x464557,0xfac143,0xfc8498]
function lamps(i:number){
 const s=i%2===0?1:-1,p=Math.floor(i/2)
 return new T.Vector3(s*[5.71,3.221,1.629,5.333,6.13,1.773][p],5.27,[4.893,4.893,4.893,-4.911,-4.911,-4.911][p])
}
// One draw each for the moving heads, shafts and patterns on the floor.
// Only twelve joint transforms change each frame. The beam direction is
// also the axis for its soft elliptical pool.
export class MovingHeads{
 group=new T.Group()
 cones:T.InstancedMesh
 spots:T.InstancedMesh
 heads:T.InstancedMesh
 p=Array.from({length:count},(_,i)=>lamps(i))
 turntables:T.Mesh[]=[]
 private matrix=new T.Matrix4()
 private goal=new T.Vector3()
 private quat=new T.Quaternion()
 private scale=new T.Vector3()
 private tone=new T.Color()
 constructor(d:Display){
  const cone=new T.CylinderGeometry(.143,1,1,18,1,true)
  cone.translate(0,-.5,0)
  const disc=new T.CircleGeometry(1,24);disc.rotateX(-Math.PI*.5)
  const build=(shape:T.BufferGeometry,frag:string)=>{
   const material=new T.ShaderMaterial({uniforms:d.uniforms,vertexShader:vertex,fragmentShader:frag,transparent:true,blending:T.AdditiveBlending,depthWrite:false})
   const item=new T.InstancedMesh(shape,material,count)
   item.frustumCulled=false
   item.renderOrder=11
   item.layers.set(FX)
   this.group.add(item)
   return item
  }
  this.cones=build(cone,haze);this.spots=build(disc,spot)
  const lamp=new Batch()
  lamp.cyl(0,.022,0,.213,.387,ink[0],S.enamel,10,.193)
  lamp.cyl(0,-.205,0,.257,.089,ink[2],S.railSteel,10)
  lamp.cyl(0,-.255,0,.204,.021,0xffffff,S.lamp,10)
  // All three surfaces already live in the prewarmed instanced pass.
  this.heads=d.copies(lamp.geometry(true),count)
  this.heads.frustumCulled=false
  this.group.add(this.heads)
  this.group.position.set(tavern.x,0,tavern.z);this.group.rotation.y=-clubFacing
  for(const s of [-1,1]){
   const b=new Batch()
   b.cyl(.063,0,0,.013,.014,0xfdf3d2,S.strip,6)
   b.box(.187,0,0,.046,.012,.012,0xff9f51,S.gilt)
   for(let j=0;j<16;j++){
    const a=TAU*j/16
    b.box(.229*cos(a),-.015,.229*sin(a),.012,.012,.011,0xdfdeda,S.railSteel,a)
   }
   const m=d.model(b,true)
   m.position.set(s*.617,2.101,8.049);this.turntables.push(m);this.group.add(m)
  }
 }
 update(eye:P,beat:number,hour:number,song:number,playing:boolean){
  this.group.visible=dist2(eye,tavern)<62**2
  if(!this.group.visible)return
  this.cones.visible=this.spots.visible=playing||clubOpen(hour)
  const {matrix,goal,quat,scale,tone}=this
  for(let i=0;i<count;i++){
   const p=this.p[i],k=i>>1,s=i%2===0?1:-1
   const t=beat*.289+k*.648
   const phase=beat*.149+k*1.356+song*.395
   const x=s*(2.861+3.542*cos(t)-1.771*cos(phase)),z=(k<3?-1:1)*(2.872+3.285*sin(phase))
   const radius=.521+.239*sin(t*.427+k*5.119)
   goal.set(x,.258,z).sub(p)
   const length=goal.length(),yaw=Math.atan2(goal.x,goal.z)
   quat.setFromUnitVectors(down,goal.normalize())
   const colour=(i+Math.floor(beat/16)+song)%colours.length
   tone.setRGB(.148,.13,.162)
   const hex=colours[(Math.floor(colour)+colours.length)%colours.length]
   tone.r+=(hex>>16&255)/255;tone.g+=(hex>>8&255)/255;tone.b+=(hex&255)/255
   tone.multiplyScalar(.847+.222*sin(i*1.227+beat*.461))
   this.heads.setMatrixAt(i,matrix.compose(p,quat,scale.setScalar(1)))
   this.heads.setColorAt(i,tone)
   this.cones.setMatrixAt(i,matrix.compose(p,quat,scale.set(radius,length,radius)))
   this.cones.setColorAt(i,tone)
   matrix.makeRotationY(yaw)
   matrix.scale(scale.set(radius*1.24,1,radius*length*.248));matrix.setPosition(x,.258,z)
   this.spots.setMatrixAt(i,matrix)
   this.spots.setColorAt(i,tone)
  }
  for(const m of [this.cones,this.spots,this.heads]){
   m.instanceMatrix.needsUpdate=true;m.instanceColor!.needsUpdate=true
  }
  this.turntables[0].rotation.y=-beat*1.939
  this.turntables[1].rotation.y=beat*1.939+sin(beat*.676)*.163
 }
}
