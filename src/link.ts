import {limits} from './sg/extent'
import {clamp,cos,dist,lerp,P,Pose,sin,wrap} from './math'
import {cars,type Mode} from './motion'
import {validFinish,type Dent} from './finish'
export const calls=['赤隼','海燕','云豹','鲸鲨','金鸢','青鹭','白鹳','黑鳍']
export const badges=['#ff885f','#5cefc8','#d5a4ff','#66c6ff','#ffce62','#fa95b6','#bcf270','#e0eafd']
export const version=4
export const carTypes:Mode[]=['car','foot','boat','heli','plane']
export type NetPose=Pose&{mode:Mode;model:number;color:number;speed:number;actor?:number;tone?:number;steer?:number;stop?:number;grade?:number;bank?:number;roll?:number;pitch?:number;wheelie?:number;kit?:number;duck?:number;air?:boolean;step?:number;swim?:number;axisF?:number;axisX?:number;vy?:number;dance?:number;finish?:number;dents?:Dent}
export type Member=NetPose&{id:number;emote:number;lobby?:boolean}
export type Standing={id:number;gate:number;time:number;out:boolean}
export type GroupRace={id:number;track:number;owner:number;phase:'forming'|'countdown'|'live'|'ended';remaining:number;players:Standing[]}
export type Snapshot={type:'world';states:Member[];race:GroupRace|null}
export type Welcome={type:'welcome';id:number;version:number;invite:string}
export type ClientMessage={type:'pose';state:NetPose}|{type:'host';track:number}|{type:'wave'|'idle'|'join'|'leave'|'start'|'cancel'}
export const label=(id:number)=>calls[id]+' '+(id+1).toString().padStart(2,'0')
export function packet(p:NetPose,kit=p.kit??0,dance=p.dance??0):NetPose{
 const state:NetPose={x:p.x,y:p.y,z:p.z,yaw:wrap(p.yaw),mode:p.mode,model:p.model,color:p.color,speed:p.speed}
 if(p.actor)state.actor=p.actor
 if(p.mode!=='foot'){
  if(p.tone!==undefined)state.tone=p.tone
  if(p.steer)state.steer=p.steer
  if(p.stop)state.stop=p.stop
  if(p.grade)state.grade=p.grade
  if(p.bank)state.bank=p.bank
  if(p.air)state.air=true
  if(p.roll)state.roll=p.roll
  if(p.pitch)state.pitch=p.pitch
  if(kit)state.kit=kit
 }
 if(p.mode==='car'&&(p.model===9||p.model===10||p.model===11)){state.roll=p.roll||0;state.pitch=p.pitch||0;state.wheelie=p.wheelie||0}
 if(p.mode==='car'&&(p.model<8||p.model===12)){
  if(p.finish)state.finish=p.finish
  if(p.dents?.some(x=>x>0))state.dents=p.dents.map(v=>Math.round(v*63)/63) as Dent
  if(kit)state.kit=kit
 }
 if(p.mode==='foot'){
  state.kit=kit;state.step=wrap(p.step||0);state.duck=p.duck||0
  state.swim=p.swim||0;state.air=!!p.air
  if(p.axisF!==undefined)state.axisF=p.axisF
  if(p.axisX!==undefined)state.axisX=p.axisX
  if(p.air&&p.vy!==undefined)state.vy=p.vy
  if(dance)state.dance=dance
 }
 return state
}
export function validState(v:any):v is NetPose{
 return v&&carTypes.includes(v.mode)&&Number.isInteger(v.model)&&v.model>=0&&v.model<cars.length&&Number.isInteger(v.color)&&v.color>=0&&v.color<12&&
   (v.actor===undefined||Number.isInteger(v.actor)&&v.actor>=0&&v.actor<=3)&&
   (v.tone===undefined||Number.isInteger(v.tone)&&v.tone>=0&&v.tone<=0xffffff)&&
   (v.stop===undefined||Number.isFinite(v.stop)&&v.stop>=0&&v.stop<=1)&&
   (v.vy===undefined||Number.isFinite(v.vy)&&Math.abs(v.vy)<=150)&&
   [v.axisX,v.axisF,v.roll,v.pitch,v.wheelie,v.steer,v.grade,v.bank].every(n=>n===undefined||typeof n==='number'&&Number.isFinite(n)&&Math.abs(n)<=1)&&
   (v.kit===undefined||Number.isInteger(v.kit)&&v.kit>=0&&v.kit<8)&&(v.air===undefined||typeof v.air==='boolean')&&
   (v.step===undefined||Number.isFinite(v.step)&&Math.abs(v.step)<=3.142)&&
   (v.dance===undefined||Number.isInteger(v.dance)&&v.dance>=0&&v.dance<=3)&&
   (v.finish===undefined||validFinish(v.finish))&&
   (v.dents===undefined||Array.isArray(v.dents)&&v.dents.length===4&&[0,1,2,3].every(i=>Number.isFinite(v.dents[i])&&v.dents[i]>=0&&v.dents[i]<=1))&&
   [v.swim,v.duck].every(n=>n===undefined||Number.isFinite(n)&&n>=0&&n<=1)&&
   [v.x,v.y,v.z,v.yaw,v.speed].every(n=>typeof n==='number'&&Number.isFinite(n))&&
   v.x>limits.west&&v.x<limits.east&&v.z>limits.north&&v.z<limits.south&&
   v.y>=-99&&v.y<=1100&&Math.abs(v.speed)<150&&Math.abs(v.yaw)<=3.142
}
export function blend(a:Member,b:Member,f:number){
 const k=dist(a,b)>62||a.mode!==b.mode||a.model!==b.model?1:clamp(f)
 return {...b,x:lerp(a.x,b.x,k),y:lerp(a.y,b.y,k),z:lerp(a.z,b.z,k),yaw:a.yaw+wrap(b.yaw-a.yaw)*k,
  step:wrap((a.step||0)+wrap((b.step||0)-(a.step||0))*k),
  duck:lerp(a.duck||0,b.duck||0,k),swim:lerp(a.swim||0,b.swim||0,k),
  grade:lerp(a.grade||0,b.grade||0,k),bank:lerp(a.bank||0,b.bank||0,k),
  steer:lerp(a.steer||0,b.steer||0,k),stop:lerp(a.stop||0,b.stop||0,k),
  roll:lerp(a.roll||0,b.roll||0,k),pitch:lerp(a.pitch||0,b.pitch||0,k),wheelie:lerp(a.wheelie||0,b.wheelie||0,k)}
}
