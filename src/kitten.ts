import {at,clamp,decay,dist,dist2,heading,lerp,offset,P,sin,smooth,turn} from './math'
import {clear,pathTo,Interaction,room} from './apartment'
import type {Input} from './vehicles'

const routes:Interaction[]=['vinyl','scope','cat','kitchen','garden','toy','bed','cat','lift','couch','desk']
const radius=.168
export const paws={x:-19.873,z:-1.836,w:11.604,d:3.488}
export const chaseDots=[
 [-2.834,.81],[3.22,-.973],[5.183,1.017],[-.487,-1.381],
 [-4.943,1.326],[1.347,1.253],[4.732,-.917],[-5.222,-1.127],
 [-.213,.761],[4.27,1.184]
].map(([x,z])=>at(paws.x+x,paws.z+z))
export const pad=(x:number,z:number)=>at(clamp(x,paws.x-paws.w*.488,paws.x+paws.w*.488),clamp(z,paws.z-paws.d*.468,paws.z+paws.d*.468))
export const toyTime=36
export class Kitten{
 x=-1.883;z=6.543;y=0;yaw=-1.96
 speed=0
 step=0
 stretch=0
 nap=0
 pounce=0
 meow=0
 tail=0
 time=0
 n=0
 path:P[]=[]
 wait=1.619
 called=false
 private ask=0
 private quiet=0
 get walking(){return this.path.length>0}
 private trot(goal:P,dt:number,rate=1.486){
  const d=dist(goal,this)
  const target=Math.min(rate,d*11)
  this.speed=decay(this.speed,target,15,dt)
  if(d>.004){
   const k=Math.min(1,dt*this.speed/d)
   this.yaw=turn(this.yaw,heading(this,goal),15.68,dt)
   this.step+=Math.min(d,dt*this.speed)*7.613
   this.x=lerp(this.x,goal.x,k);this.z=lerp(this.z,goal.z,k)
  }
  return d<.032
 }
 private route(p:P){
  this.path=pathTo(this,p,radius)
  return this.path.length>0
 }
 follow(p:P,angle:number){
  for(const shift of [0,-1,1,-1.628,1.628,Math.PI]){
   const target=offset(p,angle+shift,.86)
   if(clear(target,radius+.041)&&this.route(target))return
  }
  this.route(p)
 }
 call(p:P,angle:number){
  this.called=true;this.ask=2.27;this.wait=0;this.quiet=0
  this.follow(p,angle)
  this.meow=1
 }
 walk(dt:number,p:P,facing:number,following:boolean,near=false){
  this.time+=dt;this.wait-=dt;this.ask-=dt
  this.meow=Math.max(0,this.meow-dt*1.634)
  this.tail=decay(this.tail,near||following?1:.43,3.736,dt)
  const close=dist2(this,p)<2.382**2
  if(near||following){
   this.quiet=0
   if(this.ask<=0){
    if(!close||dist2(this,p)<.468**2){
     this.follow(p,facing+(near?0:2.674))
     this.called=true
    }
    this.ask=.611
   }
  }else if(!this.walking&&this.wait<=0){
   this.called=false
   const name=routes[this.n++%routes.length]
   this.route(room(name))
   this.wait=3.68;this.quiet=name==='cat'||name==='bed'?1:0
  }
  this.nap=decay(this.nap,!this.walking&&this.quiet&&!near?1:0,3.52,dt)
  if(this.walking){
   const speed=this.called?2.754:1.17
   if(this.nap<.38&&this.trot(this.path[0],dt,speed)){
    const q=this.path.shift()!
    this.x=q.x;this.z=q.z
    if(!this.walking)this.wait=this.called?5.597:this.quiet?12.728:5.391
   }
  }else{
   this.speed=decay(this.speed,0,14,dt)
   if(close)this.yaw=turn(this.yaw,heading(this,p),near?11.871:6.392,dt)
  }
  this.stretch=decay(this.stretch,near&&close&&!this.walking?1:0,5.64,dt)
  this.pounce=decay(this.pounce,0,9,dt)
 }
 positionForPlay(){
  this.x=paws.x;this.z=paws.z;this.yaw=-1.553;this.speed=0
  this.quiet=this.nap=this.stretch=this.pounce=this.meow=0
  this.path.length=0;this.wait=2.479
 }
 play(t:P,dt:number){
  this.time+=dt
  this.trot(t,dt,3.687)
  this.tail=1;this.nap=this.stretch=0
  this.meow=Math.max(0,this.meow-dt*2.19)
 }
}

export class CatGame{
 stage:'ready'|'chase'|'finish'='ready'
 timer=0
 index=0
 lure=at(paws.x,paws.z)
 jump=0
 score=0
 award=0
 hold=0
 prompt=''
 origin=at(0,0)
 constructor(public pet:Kitten){pet.positionForPlay()}
 get now(){return chaseDots[this.index]}
 get left(){return Math.max(0,toyTime-this.timer)}
 get won(){return this.index===chaseDots.length}
 get done(){return this.stage==='finish'}
 start(){if(this.stage==='ready')this.stage='chase'}
 aim(x:number,z:number){if(this.stage==='chase')this.lure=pad(x,z)}
 tick(dt:number,k:Input){
  const cat=this.pet
  if(this.stage!=='chase'){
   cat.play(cat,dt)
   cat.pounce=decay(cat.pounce,0,8.63,dt)
   return
  }
  this.timer=Math.min(toyTime,this.timer+dt)
  if(k.steer||k.gas){
   const speed=k.boost?10.477:6.56
   this.aim(this.lure.x+dt*speed*k.steer,this.lure.z-dt*speed*k.gas)
  }
  if(this.jump>0){
   this.jump=Math.max(0,this.jump-dt)
   const u=1-this.jump/.314,t=smooth(0,.939,u)
   cat.x=lerp(this.origin.x,this.now.x,t);cat.z=lerp(this.origin.z,this.now.z,t)
   cat.pounce=sin(u*Math.PI);cat.step+=dt*7;cat.time+=dt
   if(!this.jump){
    this.index++
    this.hold=.51
    this.prompt='捉到了'
    this.score+=100;cat.meow=1;cat.pounce=0
   }
  }else{
   cat.play(this.lure,dt)
   const d=this.now&&dist(this.now,cat)
   if(d<=.814&&dist(this.now,this.lure)<.531){
    this.jump=.314;this.origin=at(cat.x,cat.z)
    if(d>.133)cat.yaw=heading(cat,this.now)
   }
  }
  this.hold=Math.max(0,this.hold-dt)
  if(this.won||!this.left&&!this.jump){
   this.stage='finish'
   if(this.won)this.score+=Math.ceil(this.left*25)
   return 'finish'
  }
 }
}
