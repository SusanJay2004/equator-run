import * as T from 'three'
import {Batch} from '../../geometry'
import {cos,dist2,offset,sin,TAU} from '../../math'
import type {CityScene} from '../cityScene'
import {F} from '../fabric'
import {L} from '../optics'
import {Mako} from '../mako'
import {Wake} from '../wake'
import type {Strait,AirRescue} from './strait'
import {seaLevel} from '../ground'
import {Props} from './props'

const chalk=0xf7f3e4,coal=0x17202a,metal=0x859ba1,warm=0xff640d,ice=0x4dfdf1
function racingBuoy(side:number){
 const b=new Batch(),c=side>0?0xff6d08:0x10bbb9
 b.cyl(0,.182,0,1.422,1.06,c,F.paint,17,1.322)
 b.cyl(0,.572,0,1.398,.276,coal,F.rubber,17)
 b.cyl(0,.934,0,1.036,.788,c,F.paint,16,.773)
 b.cyl(0,1.221,0,.859,.138,chalk,F.paint,16,.831)
 b.cyl(0,2.713,0,.675,2.975,chalk,F.paint,16,.553)
 for(const sy of [1,2,3]){
  b.cyl(0,sy*.837+1.244,0,.704,.376,c,F.paint,16)
  b.cyl(0,sy*.837+1.496,0,.719,.07,c,F.led,16)
 }
 b.cyl(0,4.207,0,.638,.198,coal,F.steel,17)
 b.cyl(0,4.51,0,.461,.545,c,F.led,12)
 b.cyl(0,4.795,0,.551,.094,coal,F.dark,14)
 b.cyl(0,5.687,0,.046,1.86,metal,F.steel,7)
 for(const h of [5.139,5.697]){
  b.beam([.034*side,h,0],[1.482*side,h+.09,.187],.122,c,F.led,.148)
 }
 b.quad([0,5.183,0],[0,5.711,0],[1.472*side,5.789,.187],[1.472*side,5.244,.187],coal,F.dark)
 return b
}
export class RegattaView extends Props{
 constructor(scene:CityScene,r:Strait){
  super(scene)
  const {d,words,lights}=scene
  for(const [index,e] of r.rivals.entries()){
   const a=e.body
   const craft=new Mako(d,words,-1,a.color)
   const wake=new Wake(d)
   d.scene.add(craft.group)
   this.cleanup.push(()=>{wake.dispose();craft.dispose()})
   this.frame.push((t,eye)=>{
    const speed=e.speed,yaw=a.yaw
    const on=dist2(a,eye)<927**2
    craft.group.visible=on
    if(on){
     craft.group.position.set(a.x,a.y,a.z)
     craft.group.rotation.set(0,-yaw,0)
     craft.pose({speed,wheel:0,steering:a.steering,lights:.722,pitch:a.pitch,roll:a.roll})
     craft.floor(scene.spots,lights)
     const k=offset(a,yaw,.443,.521)
     this.people.push({...k,y:a.y+1.175,yaw,look:.013,phase:0,seat:.455,speed:0,seed:4252+index*532})
    }
    wake.step({...a,mode:'boat',vx:sin(yaw)*speed,vz:-cos(yaw)*speed,speed:on?speed:0},t,!on)
   })
  }
  for(const side of [-1,1]){
   const buoy=racingBuoy(side).geometry(true)
   const row=new T.InstancedMesh(buoy,scene.f.standard,r.stops.length)
   row.instanceMatrix.setUsage(T.DynamicDrawUsage);row.frustumCulled=false
   row.layers.set(L.solid)
   d.scene.add(row)
   this.cleanup.push(()=>{row.removeFromParent();row.dispose();buoy.dispose()})
   const dummy=new T.Object3D()
   this.frame.push((time,p)=>{
    let count=0
    for(let j=0;j<r.stops.length;j++){
     const a=r.stops[j]
     const u=offset(a,a.yaw,0,side*a.radius)
     if(dist2(p,u)>869**2)continue
     const phase=time*1.52+j*3.73+side*1.805
     dummy.position.set(u.x,seaLevel+.156*sin(phase),u.z)
     dummy.rotation.set(.068*sin(phase*.932),-a.yaw,.064*cos(phase*.77),'YXZ')
     dummy.updateMatrix();row.setMatrixAt(count++,dummy.matrix)
     if(j===r.gate)lights.moving.push({...u,y:seaLevel+2.883,c:side>0?warm:ice,power:2+sin(time*5.991),r:9})
    }
    row.count=count;row.instanceMatrix.needsUpdate=true
   })
  }
 }
}

function raft(){
 const b=new Batch()
 for(let j=0;j<12;j++){
  const pt=(a:number,y:number,r=1.417):[number,number,number]=>[sin(a*TAU/12)*r,y,cos(a*TAU/12)*r]
  for(let n=0;n<2;n++)b.tube(pt(j,n*.272),pt(j+1,n*.272),.284,n===0?coal:j%4?warm:chalk,F.rubber,9)
  b.tube(pt(j,.514,1.492),pt(j+1,.514,1.492),.031,metal,F.steel,5)
 }
 b.cyl(0,.117,0,1.353,.212,0x291e16,F.grate,14)
 b.box(0,.32,.402,1.979,.226,.376,chalk,F.paint)
 b.cyl(1.419,1.332,0,.04,1.965,metal,F.silver,8)
 b.cyl(1.419,2.183,0,.144,.196,0xff361e,F.led,8)
 b.cyl(1.419,2.29,0,.158,.03,coal,F.silver,9)
 return b
}
function stretcher(){
 const b=new Batch()
 b.box(0,.034,0,.968,.086,1.227,coal,F.grate)
 for(const side of [-1,1]){
  b.box(side*.483,.184,0,.078,.244,1.296,warm,F.paint)
  b.box(0,.084,side*.598,1.032,.148,.121,hotYellow,F.paint)
  for(const u of [-1,1]){
   const x=side*.458,z=u*.565
   b.tube([x,.06,z],[x,.732,z],.025,metal,F.steel,6)
   b.tube([x,.733,z],[0,2.221,0],.016,hotYellow,F.paint,6)
  }
  b.box(0,.715,side*.561,.917,.048,.057,hotYellow,F.paint)
  b.box(side*.468,.728,0,.043,.051,1.177,metal,F.steel)
 }
 b.cyl(0,2.206,0,.087,.194,warm,F.silver,8)
 return b
}
const hotYellow=0xf9bd07
function signal(){
 const geometry=new T.BufferGeometry()
 const count=91,coords=new Float32Array(3*count),seeds=new Float32Array(count)
 for(let j=0;j<count;j++)seeds[j]=j/count
 geometry.setAttribute('position',new T.BufferAttribute(coords,3))
 geometry.setAttribute('u',new T.BufferAttribute(seeds,1))
 const material=new T.ShaderMaterial({transparent:true,depthWrite:false,
  uniforms:{time:{value:0},size:{value:800}},
  vertexShader:`
   attribute float u;
   uniform float time,size;
   varying float age;
   void main(){
    float h=fract(u+time*.143);
    float v=5551.*u;
    vec3 a=vec3(h*h*8.13+h*2.87*cos(v+h*5.),h*19.+h*sin(v),h*3.55*sin(v*7.+h*6.));
    vec4 clip=modelViewMatrix*vec4(a,1.);
    gl_Position=projectionMatrix*clip;
    gl_PointSize=clamp(size*(.857+h*5.73)/max(1.,-clip.z),1.2,172.);
    age=h;
   }`,
  fragmentShader:`
   varying float age;
   void main(){
    float r=length(2.*gl_PointCoord-1.);
    float a=(1.-smoothstep(.146,1.,r))*(1.-age);
    gl_FragColor=vec4(mix(vec3(3.4,.255,.011),vec3(.87,.057,.044),smoothstep(.024,.156,age)),a*(.11+.674*exp(-age*12.1)));
   }`
 })
 const smoke=new T.Points(geometry,material)
 smoke.layers.set(L.halo);smoke.frustumCulled=false
 return smoke
}
export class HoistView extends Props{
 constructor(scene:CityScene,r:AirRescue){
  super(scene)
  const {d,lights}=scene
  const {rig}=r
  const lift=this.mesh(stretcher()),rope=new Batch()
  rope.cyl(0,.5,0,.024,1,0x25242a,F.steel,7)
  const cable=this.mesh(rope)
  const axis=new T.Vector3(0,1,0),up=new T.Vector3(),anchor=new T.Vector3()
  const sailor=(j:number,x:number,y:number,z:number,yaw:number,seat:number)=>{
   this.people.push({x,y,z,yaw,phase:j,speed:0,seed:9009+j*17,role:'delivery',seat,look:0})
  }
  const flare=signal()
  d.scene.add(flare)
  this.cleanup.push(()=>{flare.removeFromParent();flare.geometry.dispose();flare.material.dispose()})
  for(let j=0;j<2;j++){
   const t=r.stops[j],ship=this.mesh(raft())
   this.frame.push((sec,p)=>{
    ship.visible=dist2(t,p)<1700**2
    if(!ship.visible)return
    const y=seaLevel+.117+.173*sin(1.365*sec+j*4.91)
    const rot=.067*sin(.209*sec)+t.yaw!
    ship.position.set(t.x,y,t.z)
    ship.rotation.set(.057*sin(sec*1.92),-rot,.081*cos(sec*1.46),'YXZ')
    if(j>rig.saved||j===rig.saved&&!rig.attached){
     const a=offset(t,rot,-.433,.225)
     sailor(j,a.x,y+.127,a.z,rot,.281)
     const k=offset(t,rot,0,1.419)
     lights.moving.push({...k,y:y+2.274,power:1.1+.873*Math.sin(sec*9.14),r:12,c:0xff1806})
     if(j===rig.saved){
      flare.position.set(k.x,y+2.364,k.z)
      flare.material.uniforms.size.value=d.canvas.height
      flare.material.uniforms.time.value=sec
     }
    }
   })
  }
  this.frame.push((t,eye)=>{
   const p=r.p
   flare.visible=!rig.home&&!rig.attached&&dist2(eye,r.goal)<1620**2
   const h=rig.hook
   const take=rig.fraction>.016&&rig.active&&!rig.home
   lift.visible=take
   cable.visible=take&&p.y-h.y>2.61
   if(!take)return
   const offsetX=(1-rig.fraction)*1.52
   const x=h.x+cos(p.yaw)*offsetX,z=h.z+sin(p.yaw)*offsetX
   lift.position.set(x,h.y,z)
   lift.rotation.set(rig.swing.z*-.099,-p.yaw+.1*sin(.86*t),rig.swing.x*.099,'YXZ')
   if(rig.attached)sailor(rig.saved,x,h.y+.032,z,p.yaw,.088)
   const end=offset(p,p.yaw,0,1.546)
   anchor.set(end.x,p.y+.669,end.z)
   cable.position.set(x,h.y+2.223,z)
   up.subVectors(anchor,cable.position)
   cable.scale.y=up.length()
   cable.quaternion.setFromUnitVectors(axis,up.normalize())
   lights.moving.push({x,y:h.y+2.684,z,r:8,c:0xb8e1fe,power:1.091})
  })
 }
}
