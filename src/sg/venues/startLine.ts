import {Batch} from '../../geometry'
import {cos,sin} from '../../math'
import {box,line,Quarter} from '../../quarter'
import {frameFor} from '../cast'
import type {CityScene} from '../cityScene'
import {F} from '../fabric'
import {avatarPaint} from '../island'
import {Props} from '../life/props'
import {Performer} from '../performer'
import {Speedway} from '../speedway'
import {Traveller} from '../traveller'
import {TwoWheels} from '../twoWheels'

const metal=0x44515c,black=0x131c26,glass=0x071016,snow=0xf9f2d8
const treeAt=15.6
export class StartLine extends Props{
 readonly rival
 constructor(v:CityScene,readonly lane:Speedway,readonly q:Quarter){
  super(v)
  const width=lane.spec.width-.26,tint=lane.spec.light
  const {model,color,finish}=q.b.order
  const b=new Batch()
  const place=(k:number,fn:()=>void)=>{
   const p=lane.sample(k)
   b.place(p.x,p.y+.016,p.z,p.yaw,fn)
  }
  // Short, overlapping modules follow each bend. Terminate in low
  // amber markers by the braking box, not in a wall across the road.
  for(const s of [-1,1]){
   const x=width*s
   for(let k=-20;k<712;k+=5){
    const fence=k<27||k>=385&&k<421
    const cap=k%25===0||fence
    const light=k>436?0xff9741:tint
    place(k,()=>{
     b.box(x,.231,0,.352,.508,5.05,k%10?0x545c5c:0x88959e,F.stone)
     b.box(x,.484,0,.226,.274,5.06,metal,F.steel)
     b.box(x,.627,0,.092,.065,4.928,cap?light:0x859098,cap?F.led:F.steel)
     b.box(x-s*.178,.33,0,.041,.243,.32,k>436?0xff592c:snow,F.illumine)
     if(fence){
      b.box(x,.882,0,.213,.579,5.061,black,F.steel)
      b.box(x,1.21,0,.088,.047,4.99,snow,F.led)
      v.words.name(b,k%10?'EQ  •  402':'EQUATOR   RUN',x-s*.112,.882,0,k%10?2.68:3.779,.409,-s*Math.PI/2,k%10?tint:snow)
     }else if(k%50===0){
      b.box(x,1.194,0,.124,1.23,.157,metal,F.steel)
      b.box(x,1.768,0,.338,.287,.124,light,F.led)
     }
    })
   }
  }
  const arch=(start:boolean)=>place(start?treeAt:line,()=>{
   // Single cantilever at the finish leaves an unobstructed photo slit.
   for(const s of start?[-1,1]:[1]){
    const x=s*width
    b.box(x,1.409,0,.498,2.86,1.482,black,F.steel)
    for(const side of [-1,1]){
     const z=side*.57
     b.beam([x,1.82,z],[x-s*.24,6.153,z*.69],.212,metal,F.steel)
     b.beam([x,3.96,z*.79],[x-s*1.76,5.612,z*.69],.167,black,F.steel)
     b.beam([x,1.08,z*1.36],[x-s*.26,5.845,z*.81],.08,tint,F.led)
    }
    b.box(x,2.179,.758,.353,.874,.091,tint,F.led)
    b.box(x,1.48,.758,.353,.282,.091,snow,F.led)
   }
   b.box(0,6.028,0,width*2+.27,1.191,.819,black,F.steel)
   for(const s of [-1,1]){
    b.box(0,6.044,s*.422,2*width,1.034,.072,glass,F.glass)
    b.box(0,6.573,s*.47,2*width+.082,.045,.061,tint,F.led)
    b.box(0,5.489,s*.417,width*2,.058,.068,snow,F.led)
    const dir=s===1?Math.PI:0
    v.words.name(b,start?'EQUATOR   RUN':'F I N I S H',0,6.006,s*.471,width*.892,.821,dir)
    for(const side of [-1,1]){
     const x=width*.747*side
     v.words.name(b,start?'EQ  •  402':'402.336 M',x,6.028,s*.474,width*.396,.49,dir,tint)
     b.box(width*.486*side,6.042,.484*s,.044,.719,.035,tint,F.led)
    }
   }
   if(start){
    b.box(0,4.865,0,4.041,1.164,.58,black,F.steel)
    for(let n=-1;n<=1;n++)b.tube([n*1.263,4.857,0],[n*1.263,4.857,.497],.484,glass,F.steel,16)
   }
  })
  arch(true);arch(false)
  for(let i=1;i<=4;i++){
   const lamps=new Batch()
   const p=lane.sample(treeAt)
   lamps.place(p.x,p.y+.016,p.z,p.yaw,()=>{
    for(let k=0;k<Math.min(i,3);k++){
     const x=(k-1)*1.263,c=i===4?0x3aff8b:0xff4015
     lamps.tube([x,4.857,.498],[x,4.857,.54],.352,c,F.led,20)
     lamps.tube([x,4.857,.54],[x,4.857,.546],.205,i===4?0xc2ffcf:0xffcc59,F.led,16)
    }
   })
   const m=this.mesh(lamps)
   this.frame.push(()=>{m.visible=q.tree===i})
  }
  for(const sign of [-1,1]){
   const x=sign*lane.pitch
   place(0,()=>{
    for(const edge of [-1,1]){
     b.tile(x+edge*1.437,.022,0,.086,5.88,tint,F.illumine)
     for(const arrow of [-2,0,2]){
      b.tile(x+edge*1.73,.024,arrow,.16,.763,snow,F.illumine,-edge*.41)
     }
    }
    b.tile(x,.027,-2.862,2.891,.274,snow,F.illumine)
    b.tile(x,.031,2.87,2.891,.111,tint,F.illumine)
   })
   place(box,()=>{
    for(const edge of [-1,1]){
     b.tile(x+edge*1.502,.034,0,.128,20,0x87ff6c,F.illumine)
     b.tile(x,.032,edge*10,3.08,.411,0x87ff6c,F.illumine)
    }
    b.tile(x,.031,0,3.12,.269,snow,F.illumine)
   })
  }
  place(line,()=>{
   const n=Math.ceil(width/.481),w=width/n
   for(let k=-n;k<n;k++)for(let j=0;j<3;j++){
    b.tile(w*(k+.5),.03,(j-1)*w,w,w,(j+k)%2?0x101922:snow,F.stone)
   }
   for(const h of [-1,1])b.tile(0,.03,h*(1.5*w+.17),width*2,.11,tint,F.illumine)
  })
  this.mesh(b)
  const rig=new (frameFor(model))(v.d,v.words,model,avatarPaint(color),finish)
  const actor=new Performer(([1,2,0] as const)[q.track],v.f,v.words,v.cast.data)
  v.d.scene.add(rig.group)
  const p=this.rival=new Traveller(v.sim.access,lane.sample(0,lane.pitch))
  this.frame.push(t=>{
   rig.group.position.set(p.x,p.y,p.z)
   rig.group.rotation.set(p.grade,-p.yaw,0,'YXZ')
   rig.pose({speed:p.speed,steering:p.steering,wheel:p.wheel,lights:1,brake:p.stopping,pitch:p.pitch*.436,roll:0,dents:p.dents})
   if(rig instanceof TwoWheels)rig.drive(p)
   rig.seat(actor,t,p.steering,false)
   rig.floor(v.spots,v.lights)
  })
  this.cleanup.push(()=>{rig.leave(actor);actor.dispose();rig.dispose()})
 }
 move(dt:number,freeze=false){
  const {lane,q}=this,frame=q.replay(freeze)
  const place=(p:Traveller,side:number,s:number)=>{
   const c=side<0?q.a:q.b
   c.pose(p,side,q.t,dt,frame)
   const a=lane.sample(s,side*lane.pitch)
   Object.assign(p,a)
   p.vx=p.speed*sin(p.yaw);p.vz=-p.speed*cos(p.yaw)
   p.steering=2.96*sin(lane.sample(s+4).yaw-a.yaw)
   p.stopping=c.braking&&!frame?1:0
  }
  place(this.scene.sim.p,-1,frame?.a??q.a.distance)
  place(this.rival,1,frame?.b??q.b.distance)
  return frame
 }
}
