import {Euler,Quaternion,Vector3} from 'three'
import {landward,cruiseAngle,onShip,toPier} from '../../src/sg/port'
import {reception} from '../../src/reception'
import {deckPlayer} from '../../src/raidModels'
import {sleeves} from '../../src/vinyl'
import {decks,berth} from '../../src/liner'
import {tripwires} from '../../src/undertow'
import {clipCover,aimTime,chargeTime} from '../../src/wardens'
import {offset,clamp,sin,cos,dist,smooth,lerp,heading,type P} from '../../src/math'
import type {Voyage} from './voyage'
import {prop3} from './windRig'
import type {SceneProps} from './sceneProps'

export const shipSet={aircraft:102,elite:103,fan:104,fork:105,lockers:106,barrier:107,player:108,tonearm:109,vinyl:110,buoy:111,red:112,green:113,gold:114,mark:115,gate:116,hit:117,flash:118,sight:119,wake:120}
const model=shipSet,half=Math.PI*.5
type V=P&{y:number}
const ocean=(p:V)=>({...toPier(p.x,p.z),y:p.y})
export function stageShip(v:Voyage,s:SceneProps){
 const {g,trip,raid:r}=v,{i}=g,t=i.clock,p=trip.p
 const phase=r?.phase
 const at=trip.offshore?(q:V)=>q:ocean
 const a=trip.offshore?0:cruiseAngle
 function pulse(key:number,id:number,p:V,q:V,d:number){
  const gap=dist(p,q),len=Math.hypot(gap,q.y-p.y)
  if(len<.002)return
  const pos=at({x:(p.x+q.x)*.5,y:(p.y+q.y)*.5,z:(p.z+q.z)*.5})
  s.put(key,id,pos,pos.y,heading(p,q)+a,Math.atan2(q.y-p.y,gap),0,d,d,len)
 }
 const drone=(key:number,pos:V,yaw:number,size:number,boss=false,pitch=0,roll=0)=>{
  if(size<.004)return
  const q=at(pos)
  const rot=new Quaternion().setFromEuler(new Euler(pitch,-yaw-a,roll,'YXZ'))
  prop3(s,key,boss?model.elite:model.aircraft,q,rot,size)
  for(let j=0;j<4;j++){
   const off=new Vector3(j<2?-.814:.814,0,j%2?.713:-.713).multiplyScalar(size).applyQuaternion(rot)
   const spin=new Quaternion().setFromAxisAngle(new Vector3(0,1,0),t*73*(j%2?-1:1))
   prop3(s,key+1+j,model.fan,{x:q.x+off.x,y:q.y+off.y,z:q.z+off.z},rot.clone().multiply(spin),size)
  }
 }
 if(!trip.offshore){
  reception(onShip(i.p),t,guest=>{
   const q=landward(guest)
   const w=s.actor(840000+guest.seed,q,q.y,q.yaw,guest.sit,0,guest.crew?'clerk':undefined)
   w.swim=guest.swim;w.speed=guest.speed;w.phase=guest.step;w.routine=guest.dance;w.phone=guest.activity==='call'||guest.activity==='text'
  },r?.reactive?.72:0,phase==='groove')
  const level=1-smooth(-8.,9.,g.i.sky.sun.alt)
  const light=(id:number,x:number,y:number,z:number,c:number,l:number,radius:number,d=.28)=>{
   const q=toPier(berth.x+x,berth.z+z)
   if(dist(q,i.p)<58)s.lamp(id,q,y,c,l*(.52+.48*level),radius,d)
  }
  for(let j=0;j<6;j++){
   const side=j%2?-1:1
   light(101+j,(Math.floor(j*.5)-1)*4.31,21.78,side*2.99,
    j===1||j===4?0xffba81:j%2?0x96c2ff:0x98ffeb,221+51*sin(t*2.79+j),6.23,.79)
  }
  light(110,55.454,20.824,.744,0xffdda5,93,3.71,.45)
  light(111,56.515,20.177,-1.32,0x72caff,46,3.41,.32)
  light(112,52.772,20.92,.573,0xffd099,147,5.81,.49)
  light(113,51.04,9.16,8.723,0x72caff,166,5.67)
  for(let j=0;j<4;j++)light(114+j,17.15+5.35*j,22.88,(j%2?1:-1)*4.813,0xffd2a1,174,8.63,.53)
  for(const [j,h] of sleeves.entries()){
   const q=offset(h.loc,h.a,1.855)
   if(dist(q,p)>22)continue
   const z=toPier(q.x,q.z)
   s.lamp(120+j,z,h.p.y+2.53,0xffbd85,124,4.27,.293)
   if(!r&&!g.save.profile.sleeves.includes(j)){
    const z=offset(landward(h.loc),h.a+a,.568)
    s.put(29430+j,model.vinyl,z,h.p.y+1.366+.076*sin(t*2.1),a+h.a+sin(t)*.492,half,0,.672,.672,.672)
   }
  }
  const guide=r?.closest??v.guide?.next
  if(guide){
   const k=at(guide)
   s.put(29000,model.mark,k,k.y+.154+.097*sin(t*3.42),t*1.7)
   const q=dist(p,guide)
   if(q>.71&&q<53)for(let n=1;n<Math.min(q-.32,15);n+=1.25){
    const dx=n/q,m=at({x:lerp(p.x,guide.x,dx),z:lerp(p.z,guide.z,dx),y:lerp(p.y,guide.y,dx)})
    const scale=.093+.054*cos(t*5.-n)
    s.put(29001+Math.floor(n),model.flash,m,m.y+.226,0,0,0,scale,.061,scale)
   }
  }
  if(!r)return
  const board=ocean(deckPlayer)
  s.put(29020,model.player,board,board.y,a+half,0,0,.621,1,.621)
  if(phase!=='choice'&&phase!=='exit'){
   const age=phase==='needle'?r.age:0
   const pin=offset(board,a+half,.262*.621,.428*.621)
   s.put(29021,model.tonearm,pin,board.y+1.464,a+half-.857*smooth(1.626,2.528,age),-.22*smooth(1.086,1.644,age),0,.621,1,.621)
   if(age>=2.9&&v.left&&v.right){
    const q=v.left.clone().lerp(v.right,.5)
    s.put(29022,model.vinyl,q,q.y+.072,i.p.yaw,-.78+.081*sin(age*2.32),-.192,.54,.54,.54)
   }else{
    const disc=ocean({...deckPlayer,z:deckPlayer.z-.095})
    s.put(29022,model.vinyl,disc,disc.y+1.228,a+t*3.42,0,0,.621,1,.621)
   }
  }
  const origin=toPier(0,0)
  if(r.entry===1&&(phase==='service'||phase==='wire'||phase==='tune')){
   s.put(29023,model.barrier,origin,0,a)
   for(const [j,m] of tripwires.entries()){
    const q=at(m.p),width=.034+.009*cos(t*5.31+j)
    s.put(29024+j,model.red,q,q.y+m.h,a+half,0,0,width,width,2*m.half)
   }
  }
  const w=r.fight
  if(!w||phase!=='fight'&&!(phase==='down'&&r.failure==='fight'))return
  s.put(29026,model.lockers,origin,0,a)
  for(const [j,q] of w.units.entries()){
   if(q.fall>.756)continue
   const k=29030+j*10,scale=q.boss?1.492:1.24
   const pos={...q,y:Math.max(decks[2]+.394,q.y-11.36*q.fall*q.fall)}
   drone(k,pos,q.yaw,scale*(1-smooth(.598,.755,q.fall)),q.boss,-.105+.05*cos(q.t*1.769)+q.fall*4.21,.126*sin(q.t*2.9)+q.jolt*.427+q.stunned*.335+q.fall*5.805)
   if(q.hp<=0)continue
   if(w.protected&&!q.boss)pulse(k+5,model.gold,q,w.units[1],.037)
   if(q.id===w.target){
    const aim=ocean(q)
    s.put(k+6,model.sight,aim,aim.y,a+half,0,t*1.322,scale,scale,scale)
   }
   if(q.flash>0){
    const z=ocean(q),flash=.213+q.flash*1.275
    s.put(k+7,model.hit,z,z.y,0,0,0,flash,flash,flash)
   }
   if(q.cool<chargeTime&&!q.stunned){
    const gun={...offset(q,q.yaw,.752*scale),y:q.y-.29*scale},b=q.lock
    const ratio=Math.min(1,clipCover(gun,b)),red=q.cool<aimTime
    pulse(k+8,red?model.red:model.gold,gun,{x:lerp(gun.x,b.x,ratio),y:lerp(gun.y,b.y,ratio),z:lerp(gun.z,b.z,ratio)},red?.043:.019)
   }
  }
  if(v.right){
   const reload=sin(Math.PI*clamp(w.charge/1.235))
   const anchor=i.follow.mode===2?{...offset(i.p,i.p.yaw,.741,.287),y:i.p.y+1.199-.31*p.duck+.088*sin(w.lift)-.157*reload}:v.right
   s.put(29100,model.fork,anchor,anchor.y,i.p.yaw,w.lift+.263*w.kick-.84*reload,.273*reload)
  }
  if(w.shield>0){
   const shield=offset(i.p,i.p.yaw,.747)
   s.put(29101,model.wake,shield,i.p.y+1.039,i.p.yaw,0,t*4,1.13,1.13,1.13)
  }
  for(const [j,q] of w.bolts.entries()){
   const u=clamp(.081/q.life)
   pulse(29110+j,q.kind==='enemy'?model.red:model.green,q.at,
    {x:lerp(q.at.x,q.from.x,u),y:lerp(q.at.y,q.from.y,u),z:lerp(q.at.z,q.from.z,u)},.102)
  }
  for(const [j,q] of w.sparks.entries()){
   const z=ocean(q),size=.111+(q.kind==='pop'?.969:.321)*(1-clamp(q.t/q.life))
   s.put(29160+j,model.hit,z,z.y,t,t*.913,0,size,size,size)
  }
 }else if(r?.chase&&(phase==='chase'||phase==='down')){
  const c=r.chase
  for(let j=c.i;j<Math.min(c.i+3,c.gates.length);j++){
   const q=c.gates[j],key=29300+j*3
   if(!c.air){
    for(const d of [-1,1])s.put(key+(d===1?1:0),model.buoy,offset(q,q.yaw,0,d*q.r),q.y+.178*sin(t*1.579+j),q.yaw,0,d*.06*sin(t))
   }
   s.put(key+2,j===c.i?model.gate:model.wake,q,q.y,q.yaw,0,0,q.r,q.r,Math.max(1,q.r*.656))
  }
  for(const j of [0,1]){
   const q=c.pursuer(p,j)
   drone(29344+j*5,q,q.yaw,1.87,!!j,-.168,sin(t+j)*.19)
  }
  const q=c.shot
  if(q)s.put(29360,model.hit,q,q.y,t*10,0,0,.59,.59,.59)
 }
}
