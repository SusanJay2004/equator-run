import * as T from 'three'
import {abs,clamp,cos,decay,dist,heading,max,offset,sin,smooth,turn,wrap} from './math'
import {FX} from './layers'
import {Waterbike} from './waterbike'
import {followLine,rideLine} from './raceTrace'
import {Spray} from './spray'
import {WakeRace} from './wakeline'
import {RacerView} from './racer'
import {FloatCourse} from './floatCourse'
import type {Kicker} from './regatta'
export interface WaterRig{
 scene:T.Object3D
 camera:T.PerspectiveCamera
 mat:T.Material
 height:number
 uniforms:Record<string,T.IUniform>
}


class Echo{
 root=new T.Group()
 bike=new Waterbike()
 rider:RacerView
 private uniforms={opacity:{value:0},age:{value:0}}
 private beads=new T.InstancedMesh(new T.OctahedronGeometry(1),new T.MeshBasicMaterial({
  color:new T.Color(1.41,.261,1.183),transparent:true,opacity:.87,depthWrite:false
 }),26)
 private tr=new T.Object3D()
 constructor(){
  const mat=new T.ShaderMaterial({
   uniforms:this.uniforms,transparent:true,depthWrite:false,
   vertexShader:`
    varying float rim;
    varying vec3 uvw;
    void main(){
     vec4 p=modelViewMatrix*vec4(position,1.);
     rim=1.-abs(dot(normalize(normalMatrix*normal),normalize(p.xyz)));
     uvw=(modelMatrix*vec4(position,1.)).xyz;
     gl_Position=projectionMatrix*p;
    }
   `,
   fragmentShader:`
    varying float rim;
    varying vec3 uvw;
    uniform float opacity,age;
    void main(){
     float pulse=.55+.45*sin(uvw.y*57.-age*8.);
     vec3 c=mix(vec3(.432,.047,.667),vec3(1.567,.272,1.4),rim);
     c+=vec3(.82,.78,.9)*smoothstep(.7,1.,rim);
     gl_FragColor=vec4(c,opacity*(.103+.154*pulse+.47*rim));
    }
   `
  })
  this.rider=new RacerView(mat,0)
  this.root.add(this.rider.root,this.beads)
  this.root.traverse(o=>o.layers.set(FX))
  this.beads.frustumCulled=false
 }
 update(a:WakeRace){
  const line=a.chase!,t=a.now,b=this.bike
  rideLine(line,b,t,a.map.basin)
  const d=dist(a.bike,b)
  const show=smooth(.58,2.61,d)*smooth(226,151,d)
  this.uniforms.opacity.value=show
  this.uniforms.age.value=a.age
  this.rider.root.visible=show>.011
  if(this.rider.root.visible)this.rider.draw(b,a.age)
  const tr=this.tr
  const n=this.beads.count=26
  for(let i=0;i<n;i++){
   const j=(i-1)>>1
   const p=i?followLine(line,t-(.046+j*.034)):b
   const s=i%2?1:-1
   const flank=(.394+.123*j)*s
   const fade=i?smooth(13,2,j)*show:clamp(.43+show*.64)
   const y=i?.238:.127*sin(3*a.age)+2.36
   tr.position.set(p.x+(i?flank*cos(b.yaw):0),p.y+y,p.z+(i?flank*sin(b.yaw):0))
   tr.rotation.set(i?j:0,i?j:2*a.age,0)
   const size=i?.104*fade:fade*clamp(.062+d*.004,.093,.501)
   tr.scale.set(size,size*1.65,size)
   tr.updateMatrix();this.beads.setMatrixAt(i,tr.matrix)
  }
  this.beads.instanceMatrix.needsUpdate=true
 }
}

export class WakeShot{
 private echo?:Echo
 spray:Spray
 root=new T.Group()
 course:FloatCourse
 pilots:RacerView[]=[]
 private look=new T.Vector3()
 private eye=new T.Vector3()
 private yaw=0;private pitch=0;private lift=0
 private previous?:WakeRace
 private viewId=-1
 constructor(public d:WaterRig,all?:Kicker[]){
  this.spray=new Spray(d,this.root)
  this.course=new FloatCourse(d,all)
  this.root.add(this.course.root)
  d.scene.add(this.root)
  for(let i=0;i<4;i++){
   const rider=new RacerView(d.mat,i)
   this.pilots.push(rider)
   this.root.add(rider.root)
  }
 }
 update(a:WakeRace|undefined,dt:number,shake:boolean,photo=false,snap=false){
  const first=this.previous!==a
  this.root.visible=!!a
  this.previous=a
  if(!a)return
  const helmet=a.view===1&&!a.reverse&&!photo
  this.course.update(a,photo)
  this.spray.update(a)
  for(let i=0;i<4;i++){
   const b=a.racers[i]?.bike,rider=this.pilots[i]
   rider.root.visible=!!b
   if(!b)continue
   rider.draw(b,a.age,helmet&&!i)
  }
  if(a.chase&&a.go&&a.now<a.chase.seconds&&!a.finished){
   if(!this.echo){
    this.echo=new Echo()
    this.root.add(this.echo.root)
   }
   this.echo.root.visible=true
   this.echo.update(a)
  }else if(this.echo)this.echo.root.visible=false
  if(photo)return
  a.orbit=max(0,a.orbit-dt)
  const orbit=a.orbit>0
  const id=a.reverse?3:a.view
  const cut=snap||first||this.viewId!==id
  this.viewId=id
  const b=a.bike,v=clamp(abs(b.speed)/39),camera=this.d.camera
  const tall=clamp((1.39-camera.aspect)*1.127)
  const side=a.view===2&&!a.reverse
  const idle=a.ready||a.finished
  const opening=a.finished?1:a.ready?1:smooth(.93,2.941,a.countdown)
  const gate=a.gate
  const anticipate=gate?clamp(wrap(heading(b,gate)-b.yaw),-.466,.466):0
  const base=b.yaw+.164*anticipate
  const yaw=a.reverse?b.yaw+Math.PI:orbit?a.angle:helmet?b.yaw:
   side?b.yaw+1.327+.541*sin(.251*a.age):base+opening*(a.finished?-1.161-.27*a.grace:-1.231+.584*sin(a.age*.366))
  const pitch=orbit?a.tilt:helmet?.334-.83*b.pitch:side?.163+.121*sin(.633*a.age):
   .227-.061*v+opening*(-.129+.073*sin(.621*a.age))+.164*smooth(1.39,5.23,b.clearance)-.223*b.pitch
  const h=helmet?b.y:idle?b.y*.833-.273:b.y
  this.yaw=cut?yaw:turn(this.yaw,yaw,orbit||helmet?25:side?4.67:7.89,dt)
  this.pitch=cut?pitch:decay(this.pitch,pitch,orbit?19:helmet?9.59:6.87,dt)
  this.lift=cut?h:decay(this.lift,h,b.airborne||b.ramp?13.1:helmet?24:5.13,dt)
  if(!orbit){a.angle=this.yaw;a.tilt=this.pitch}
  const stand=(side?9.65:5.463+v*1.57+opening*.419)+tall*2.19
  const arm=helmet?0:stand*a.zoom
  const delta=clamp(b.y-this.lift,-.48,.78)
  const focus=helmet?1.471:side?.872:1.069+.162*v
  const pos=offset(b,this.yaw,helmet?-.092:-arm*cos(this.pitch),helmet?b.nozzle*.154:0)
  const ahead=offset(b,this.yaw,helmet?13:0)
  let altitude=this.lift+focus+arm*sin(this.pitch)
  if(!helmet){
   altitude=max(altitude,a.sea.level(pos.x,pos.z)+.737)
   for(const r of a.jumps){
    if(abs(pos.x-r.x)+abs(pos.z-r.z)>38)continue
    const dx=pos.x-r.x,dz=pos.z-r.z
    const f=dz*cos(r.yaw)-dx*sin(r.yaw),x=dx*cos(r.yaw)+dz*sin(r.yaw)
    if(f>-.71&&f<r.run+1&&abs(x)<r.span*.51+.35)altitude=max(altitude,a.sea.level(r.x,r.z)+r.rise*(1-f/r.run)+1.31)
   }
  }
  this.eye.set(pos.x,altitude,pos.z)
  this.look.set(ahead.x,this.lift+focus+(helmet?-13*Math.tan(this.pitch):delta*.706+(side?-.074:opening*.087+.21*v+.351)),ahead.z)
  if(helmet){
   // During a take-off the contact point can rise more than a metre
   // between rendered frames. Attach the eye to the hull, not to a
   // filtered sea height which would put the camera behind the dash.
   const helmetRig=this.pilots[0].body
   helmetRig.localToWorld(this.eye.set(b.nozzle*.043,1.552,.068))
   const tilt=orbit?this.pitch:.341-.873*b.pitch
   this.look.set(this.eye.x+13*sin(this.yaw),this.eye.y-13*Math.tan(tilt),this.eye.z-13*cos(this.yaw))
  }
  camera.position.copy(this.eye);camera.lookAt(this.look)
  if(shake){
   camera.rotateZ(b.roll*(helmet?.581:side?.076:.126))
   camera.position.y+=.063*b.hit*sin(a.age*52)+.045*b.landing*sin(a.age*72)
  }
  camera.fov=(helmet?88:side?41:idle?48:59-opening*11)+tall*16+v*6.76
  camera.updateProjectionMatrix();camera.updateMatrixWorld()
  return this.yaw
 }
}
