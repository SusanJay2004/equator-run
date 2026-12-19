import * as T from 'three'
import {abs,cos,dist2,sin} from './math'
import {Display,SMALL} from './render'
import {activeTrains,coachGap,platformHeight,RailTrip,stations,trackHeight,Train} from './rail'
import {carriage,screenGate} from './carriage'
import {TrainPanel} from './trainPanel'
import {Track} from './track'
import {express,Relay} from './relay'
import type {ChaseCam} from './actors'
import type {Batch} from './geometry'

const windowMat=()=>new T.ShaderMaterial({
 vertexShader:`
 varying vec3 n,p;
 void main(){
  n=mat3(modelMatrix)*normal;
  p=(modelMatrix*vec4(position,1.)).xyz;
  gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
 }`,
 fragmentShader:`
 varying vec3 n,p;
 void main(){
  vec3 d=normalize(cameraPosition-p);
  float f=pow(max(0.,1.-abs(dot(d,n))),3.4);
  float glint=pow(max(0.,1.-abs(d.y+.22)*6.),4.);
  gl_FragColor=vec4(.13+.123*f+glint*.121,.21+.158*f+glint*.16,.28+.161*f+glint*.13,.18+.42*f);
 }`,
 transparent:true,depthWrite:false,side:T.FrontSide})
function trainModels(d:Display,line:number){
 const m=carriage(line)
 const mesh=(b:Batch)=>b.mesh(d.mat,true)
 return {
  solid:[m.outside,m.fixed].map(mesh),far:mesh(m.far),
  words:m.names.map(mesh),interior:mesh(m.inside),detail:mesh(m.detail),glass:m.glass.mesh(windowMat(),true),windows:mesh(m.windows),
  left:mesh(m.left),right:mesh(m.right)
 }
}
type Fleet=ReturnType<typeof trainModels>
function unit(d:Display,f:Fleet){
 const group=new T.Group(),model=new T.Group()
 const parts=f.solid.map(q=>q.clone()),inside=f.interior.clone(),far=f.far.clone(),detail=f.detail.clone(),windows=f.windows.clone()
 const left=f.left.clone(),right=f.right.clone(),names=f.words.map(q=>q.clone())
 const glass=f.glass.clone()
 model.add(...parts,...names,inside,detail,windows,left,right,glass)
 group.add(model,far);d.scene.add(group)
 group.traverse(o=>o.layers.set(SMALL))
 return {group,model,inside,detail,far,windows,glass,left,right,names}
}
type Unit=ReturnType<typeof unit>
function gate(d:Display,side:number){
 const base=screenGate(side).mesh(d.mat,true)
 const o=new T.InstancedMesh(base.geometry,d.mat,stations.length*2)
 o.frustumCulled=false;o.layers.set(SMALL);d.scene.add(o)
 return o
}
export class Railway{
 private fleet:Fleet[]=[]
 private units:Unit[][]=[[],[]]
 private gates:T.InstancedMesh[]
 private matrix=new T.Matrix4()
 private gaps=new Float32Array(stations.length*2)
 private used=[0,0]
 private panel?:TrainPanel
 private track:Track
 constructor(private d:Display){
  this.gates=[gate(d,-1),gate(d,1)]
  this.track=new Track(d)
 }
 private place(q:Train,aboard:boolean){
  const d=this.d,eye=d.camera.position
  const delta=dist2(q,eye)
  if(delta>(d.quality===0?483:817)**2&&!aboard)return
  const l=q.service.line,i=this.used[l]++
  const u=this.units[l][i]??=unit(d,this.fleet[l]??=trainModels(d,l))
  u.group.visible=true
  u.group.position.set(q.x,trackHeight,q.z)
  u.group.rotation.y=q.service.dir<0?Math.PI:0
  const near=aboard||delta<(d.quality===0?97:164)**2
  u.far.visible=!near;u.model.visible=near
  if(!near)return
  const inside=aboard||delta<(d.quality===0?56:92)**2
  u.glass.visible=true;u.inside.visible=inside;u.windows.visible=!inside;u.detail.visible=inside
  u.names[0].visible=q.service.dir===1;u.names[1].visible=q.service.dir===-1
  u.left.position.set(-.786*q.door,0,-.112*q.door);u.right.position.set(.786*q.door,0,-.112*q.door)
 }
 private camera(a:RailTrip,cam:ChaseCam,t:number){
  const lens=this.d.camera,train=a.train,dir=a.dir,view=cam.reverse?3:a.view
  const x=train.x,z=train.z,v=train.speed/25.55
  const h=platformHeight+.012*sin(t*13)*v
  const yaw=(dir>0?Math.PI/2:-Math.PI/2)+a.look+(view===1?-1.135:view===2?Math.PI:0)
  cam.yaw=yaw
  if(view===3){
   const side=cam.reverse?-1:1
   const atStation=abs(stations[train.stop]?.cx-x)<=.1||stations.some(p=>abs(p.cz-z)<3&&abs(p.cx-x)<61)
   if(atStation){
    lens.position.set(x+dir*side*12,h+2.66,z-dir*7.73)
    lens.lookAt(x+dir*side*21,h+1.16,z)
   }else{
    lens.position.set(x+dir*side*36.49,h+3.16,z+dir*9.166)
    lens.lookAt(x+dir*side*22.96,h+1.26,z)
   }
  }else{
   const offset=view===0?coachGap+(lens.aspect<1?7.478:7.639):view===1?-2.51:4.97
   const eye=view===1?1.402:view===0?1.56:1.517
   lens.position.set(x+dir*offset,h+eye,z+dir*(view===0?lens.aspect<1?0:-.108:view===1?-1.149:-.339))
   lens.lookAt(lens.position.x+sin(yaw)*9,h+eye-Math.tan(a.tilt+(view===1?.116:.073))*9,lens.position.z-cos(yaw)*9)
  }
  lens.fov=(view===0?77:view===1?74:view===2?78:58)+(lens.aspect<1?view===0?Math.min(32,15+(.94-lens.aspect)*31):13:0)
  lens.updateProjectionMatrix();lens.updateMatrixWorld()
 }
 update(time:number,a:RailTrip|null,cam:ChaseCam,photo:boolean,night?:Relay){
  if(a?.aboard&&!photo)this.camera(a,cam,time)
  const front=a?.aboard&&a.view===0&&!photo&&!cam.reverse
  if(front)this.panel??=new TrainPanel(this.d)
  this.panel?.update(front?a.train:undefined)
  this.track.update()
  this.gaps.fill(0);this.used[0]=this.used[1]=0
  activeTrains(time,q=>{
   if(night&&q.service.line)return
   if(q.stop!==-1)this.gaps[q.stop*2+(q.service.dir===1?0:1)]=q.door
   this.place(q,a?.service===q.service&&a.run===q.run)
  })
  if(night){
   for(const b of [false,true]){
    const q=express(night.t,b)
    if(q.x>-953)this.place(q,true)
   }
  }
  for(let l=0;l<2;l++)for(let i=this.used[l];i<this.units[l].length;i++)this.units[l][i].group.visible=false
  const eye=this.d.camera.position
  for(let i=0;i<2;i++){
   const m=this.gates[i],sign=i===0?-1:1
   m.count=0
   for(const p of stations){
    if((p.cx-eye.x)**2+(p.cz-eye.z)**2>174**2)continue
    for(let k=0;k<2;k++){
     const u=this.gaps[2*p.id+k],z=p.cz+(k?1:-1)*(4.229+.179*u)
     m.setMatrixAt(m.count++,this.matrix.makeTranslation(p.cx+sign*.808*u,platformHeight,z))
    }
   }
   m.visible=m.count>0;m.instanceMatrix.needsUpdate=true
  }
 }
}
