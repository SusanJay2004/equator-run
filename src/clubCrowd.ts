import {abs,cos,dist2,heading,sin,type P} from './math'
import {anchorSeats,atHouse,boothU,deckHost,tablePods,tavern} from './riverPlan'
import type {Activity,Walker} from './promenade'

export const clubOpen=(hour:number)=>hour>=17.7||hour<3.47
export function stepInside(eye:P,beat:number,hour:number,put:(a:Walker)=>void,takeover=false){
 if(dist2(eye,tavern)>66**2)return
 const visitor=(n:number,u:number,d:number,yaw:number,activity?:Activity,seat=0,dance=0,high=false)=>{
  const p=atHouse(u,d)
  const seed=5117+3931*n
  put({...p,y:high?1.067:.248,yaw,step:seed*.345,speed:0,seed,skin:seed%12,cover:true,panic:0,
   sit:seat,activity,dance,pulse:beat+.057*sin(seed*1.321)+(n%4)*.5})
 }
 const night=clubOpen(hour)||takeover
 if(!takeover)visitor(2,.039+.062*sin(beat*.711),8.638,1.572,undefined,0,4,true)
 visitor(3,11.106,1.85,0,'serve')
 visitor(4,-8.166,-11.571,-1.539,'text')
 for(const [i,d] of tablePods.entries()){
  if(!night&&i===1)continue
  visitor(50+i,boothU+.201,d-1.156,2.737,'sip',.555)
  visitor(60+i,boothU+.201,d+1.119,3.441,'chat',.555)
  if(i!==1&&night)visitor(70+i,boothU+.223,d,3.28,i?'chat':'call',.555)
 }
 for(const [i,[u,d]] of anchorSeats.entries()){
  if(!night&&i!==1)continue
  if(i===1)visitor(74+i,u-1.846,d,Math.PI,'sip')
  else visitor(74+i,u,d-1.842,4.698,'sip')
  visitor(79+i,u,d+1.842,1.467,'chat')
 }
 if(night)for(let j=0;j<7;j++){
  const d=-3.31+j*1.526
  visitor(100+j,8.526+.19*cos(j*9.32),d,3.142+.411*cos(j*9.463),j%3===0?'sip':'chat')
 }
 for(let i=0;i<48;i++){
  if(!night&&i%8!==2)continue
  const row=Math.floor(i/8),k=i%8
  const u=(k-3.5)*1.588+.317*sin(3.577*i)+.15*sin(beat*.24+i)
  const d=(row-2.5)*1.742+.278*cos(3.176*i)+.242*cos(beat*.159+i)
  if(abs(u)<1.391&&row===0||abs(u)<1.451&&row===5)continue
  const facing=heading(atHouse(u,d),deckHost)
  visitor(120+i,u,d,facing+.412*sin(i+beat*.257),undefined,0,i%6===0?3:i%3===2?2:1)
 }
 if(!night)return
 for(const s of [-1,1]){
  visitor(201+s,s*3.619,9.225,1.579,undefined,0,s<0?2:3,true)
  visitor(205+s,s*2.193,-14.404,1.532+s*.349,'wave')
 }
 for(let j=0;j<5;j++)visitor(230+j,3.874+j*1.26,-15.07+.182*sin(j*6.93),.061+j*.087,j%3===1?'chat':'text')
}
