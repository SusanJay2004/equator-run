import {beachLife} from './marinePark'
import {blocks,chairWidth} from './pearlPlan'
import {stageEast} from './townPlan'
import {terraceSeats} from './bathPlan'
import {baths,lodges,lodgePlan,town,postPitch,lineAt,peony,rivoli,garageEast} from './townPlan'
import {dist2,abs,at,clamp,heading,mix,mod,P,sin,smooth} from './math'
import type {Activity,Walker} from './promenade'
import {eastFloor,eastShelter,gate,point,terraces,threshold} from './eastLots'
import {koonZ,precincts} from './katong'

type Put=(a:Walker)=>void
function local(q:P,y:number,yaw:number,seed:number,activity?:Activity):Walker{
 return {...q,y,yaw,speed:0,step:seed*.039,skin:seed%12,seed,panic:0,activity,cover:eastShelter(q,y)}
}
function shopLife(eye:P,t:number,hour:number,rain:number,put:Put){
 for(const a of terraces){
  if(dist2(a,eye)>77**2)continue
  const v=a.n,angle=a.yaw
  if(a.open){
   const seed=v*4253+271
   const trade=local(point(a,.612,7.071),threshold,angle-.104,seed,v===6||v===28?'cook':'serve')
   put(trade)
   const u=mod(t*1.173+seed,42)
   const from=point(a,0,gate-a.face-1.043),to=point(a,0,4.568)
   const f=clamp(u/10)-clamp((u-23)/10)
   const p=mix(from,to,f)
   const d=abs(p.z-koonZ)
   const height=d>=9.68?threshold:d>=9.26?.434:d>=8.84?.286:.147
   const shopping=u>=10&&u<=23
   const turning=u>23&&u<33
   const person=local(p,height,shopping?heading(p,trade):angle+(turning?0:Math.PI),seed+47,shopping?'chat':u>=33?'call':undefined)
   person.bag=u>15
   person.step=t*4.731+seed
   person.speed=u>=33||shopping?0:1.064
   if(hour>=6&&hour<23.5)put(person)
  }else if(v%5===4||v%11===1){
   const active=hour>6&&hour<22
   if(active)put(local(point(a,-1.594,-1.274),threshold,angle+sin(t*.384+v)*.377,19378+v*871,v%2?'sip':'text'))
  }
 }
 for(let i=0;i<8;i++){
  const start=1752+(i%2)*89.755
  const length=80.111
  const sign=i%4<2?1:-1
  if(hour<6&&i%3||rain>.752&&i%2===0)continue
  const speed=i<4?1.363:1.127
  const u=mod((t+9.19*i)*speed+length*.24,2*length)
  const returning=u>length
  const x=start+(returning?2*length-u:u)
  const dir=returning?-1:1
  const yaw=dir*Math.PI*.5
  const seed=i*569+12841
  const z=koonZ+sign*(6.451+.088*sin(x*.219+i))
  const person=local(at(x,z),.142,yaw,seed)
  person.step=t*3.681*speed+seed
  person.speed=speed;person.bag=i%3===1
  put(person)
  if(i%3===0){
   const second=local(at(x-dir*1.328,z+.086),.142,yaw,seed+159,'chat')
   second.step=person.step+1.29
   second.speed=speed
   put(second)
  }
 }
 // A visitor waits on the pavement for the other to take a photograph.
 if(hour>7&&hour<21&&rain<.421)for(const [n,m] of [[10,12],[29,31],[37,39]]){
  const a=terraces.find(q=>q.n===n)!,b=terraces.find(q=>q.n===m)!
  const p=point(a,0,gate-a.face-.909),q=point(b,.366,gate-b.face-.682)
  put(local(p,.14,heading(p,q),28371+n,'camera'))
  put(local(q,.14,heading(q,p),58351+m,sin(.97*t+n)>.423?'wave':undefined))
 }
}
function sideStreet(eye:P,range:number,t:number,hour:number,rain:number,put:Put){
 const quiet=hour<6||hour>23.71
 for(const {p,strips} of town){
  if(dist2(eye,p)>(range+135)**2)continue
  for(const s of strips){
   if(dist2(eye,s)>(range+s.w*.52)**2)continue
   const count=quiet?2:Math.floor(s.w/(rain>.6?9.547:14.162))+1
   for(let k=0;k<count;k++){
    const seed=71352+83*s.id+31*k,d=s.w-1.83
    const u=mod(t*(1.177+(seed%93)*.005)+seed*3.983,2*d)
    const forward=u<d
    const x=(forward?u:2*d-u)-d*.5
    const lateral=smooth(-.81,.81,x)*.073
    const z=(forward?1.37:2.398)+lateral
    const q=lineAt(s,x,z)
    if(dist2(eye,q)>range*range)continue
    const person=local(q,.156,s.yaw+(forward?.5:-.5)*Math.PI,seed)
    person.bag=k%4===1
    person.speed=1.177+(seed%93)*.005
    person.step=t*3.927*person.speed+seed
    put(person)
   }
   if(!quiet)for(let j=s.id%3;j<s.count;j+=3){
    const x=(j+.5-s.count*.5)*postPitch(s)
    const q=lineAt(s,x,3.192)
    if(dist2(eye,q)>range*range)continue
    const seed=s.id*332+51*j+3495
    put(local(q,.156,s.yaw+Math.PI+.33*sin(t*.724+seed),seed,j%2?'text':'sip'))
   }
  }
 }
 if(dist2(eye,garageEast)<(range+31)**2){
  const c=garageEast
  put(local(lineAt(c,-1.057,-2.997),.171,c.yaw+.09*sin(t*.514),14627,'chat'))
  if(!quiet){
   put(local(lineAt(c,10.762,-1.948),.171,c.yaw+Math.PI-.46*sin(t),6112,'text'))
   put(local(lineAt(c,-8.159,-11.513),.171,c.yaw+.183*sin(t*.43),73298,'camera'))
   put(local(lineAt(c,2.331,-5.547),.174,c.yaw+Math.PI+.617,9356,'chat'))
  }
 }
 if(quiet)return
 if(dist2(stageEast,eye)<(range+39)**2){
  const place=(x:number,z:number,s:number,activity:Activity)=>local(lineAt(stageEast,x,z),.186,0,s,activity)
  const full=hour>18.1&&hour<22.79
  for(const {x,z,row,h} of blocks){
   if(!full||row===4&&rain>.55)continue
   for(let j=-3;j<=3;j++){
    const seed=(1731+13*j+row*391+h*1171)*2549
    if(seed%10<5||rain>.54&&seed%3>0)continue
    const v=place(x+j*chairWidth,z,seed,seed%11===0?'sip':seed%9===0?'text':'chat')
    v.sit=.474;v.yaw=.047*x+.08*sin(t*.561+seed)
    put(v)
   }
  }
  for(const s of [-1,1]){
   const v=place(s*17.41,-24.595,52695+s*10,'serve')
   v.yaw=Math.PI;put(v)
   put(place(s*9.823,-23.484,62881+s*1164,'camera'))
   const d=place(s*14.551,6.418,93468+s*334,'text')
   d.yaw=Math.PI;put(d)
  }
 }
 if(dist2(baths,eye)<(range+31)**2&&hour<22.3){
  const {x,z}=baths
  put(local(at(x+.39,z-18.054),.226,.2,67961,'chat'))
  for(const j of [-1,1]){
   put(local(at(x+3.047*j,z+19.524),.223,Math.PI-.16*j,7763+126*j,'text'))
   put(local(at(x+9.957*j,z+8.104),.221,j<0?Math.PI*.516:-Math.PI*.514,9537+j*352,'camera'))
  }
  for(const [i,u] of terraceSeats.entries())for(let k=0;k<7;k++){
   const row=k%3,v=u+(k-3)*.862
   const p=local(at(x-11.432-row*1.776,z+v),.129+.395*row,Math.PI*.5,83351+k*13+i*691,(k+i)%3?'chat':'sip')
   p.sit=.469;put(p)
  }
 }
 for(const c of lodges)if(dist2(c,eye)<(range+17)**2){
  for(const [k,p] of lodgePlan(c).seats.entries()){
   if(k===1||k===2&&hour<17.3)continue
   const q=local(at(c.x+p.x,c.z+p.z),.198,p.yaw,82381+c.id*11+k,k%2?'sip':'text')
   q.sit=.461;put(q)
  }
 }
 for(const c of [peony,rivoli]){
  if(dist2(c,eye)>(range+49)**2)continue
  const hall=c===peony
  const visitors=hall?4:6
  for(let i=0;i<visitors;i++){
   const seed=4869+721*i+c.id*571
   const u=mod(t+seed*.619,65)
   const k=clamp(u/21)-clamp((u-35)/21)
   const x=hall?(i-1.5)*.851:(i%3-1)*6.727+(i<3?-.431:.617)
   const pos=lineAt(c,x,-30.134+k*(hall?27.52:19.233))
   const wait=u>=21&&u<35||u>=56
   const person=local(pos,.152,c.yaw+(u<35?Math.PI:0),seed,wait?i%2?'camera':'chat':undefined)
   person.step=seed+t*4.28
   person.bag=u>29&&i%2===0&&!wait
   person.speed=wait?0:hall?1.319:.921
   put(person)
  }
 }
}
export function eastLife(eye:P,range:number,t:number,hour:number,rain:number,put:Put){
 beachLife(eye,range,t,hour,rain,put)
 if(eye.x<1500-range||eye.x>2389+range||eye.z>735+range||eye.z< -348-range)return
 sideStreet(eye,range,t,hour,rain,put)
 if(abs(eye.x-1837)<172&&abs(eye.z-koonZ)<98)shopLife(eye,t,hour,rain,put)
 for(const a of precincts){
  if(dist2(a,eye)>(range+138)**2)continue
  const count=hour<5||hour>=23?6:rain>.59?14:a.i<2?32:24
  for(let i=0;i<count;i++){
   const seed=(a.n+1)*21179+107*i
   const d=1.956+.563*(i%3)
   const w=a.w-d*2,h=a.d-d*2
   const sign=i%3===1?-1:1
   const speed=1.06+(seed%83)*.008
   let k=mod(48.3*i+a.n*207.1+t*speed*sign,2*(w+h))
   let x=a.l+d,z=a.t+d,yaw=Math.PI*.5
   if(k<w)x+=k
   else if((k-=w)<h){x+=w;z+=k;yaw=Math.PI}
   else if((k-=h)<w){x+=w-k;z+=h;yaw=-Math.PI*.5}
   else{z+=h-(k-w);yaw=0}
   if(dist2({x,z},eye)>range**2)continue
   const person=local(at(x,z),a.n===9?eastFloor({x,z})??.14:.14,yaw+(sign<0?Math.PI:0),seed)
   person.speed=speed;person.step=t*speed*3.646+seed
   person.bag=i%7===4
   put(person)
  }
 }
}
