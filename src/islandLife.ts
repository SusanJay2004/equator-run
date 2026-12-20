import {abs,at,clamp,cos,dist2,heading,lerp,min,mod,offset,P,sin,smooth,TAU} from './math'
import {perch,shelters,promenade,promenadeZ} from './paths'
import {inPlunge,lantern,reef,poolCabana,roofTrees} from './terraces'
import {shacks,resortAxis,shopfronts,plaza,parasols,beachHuts,gardens} from './isleLots'
import {south,starLand,swimmingZone,stationX} from './star'
import {skiPort,landingY,slip,pierLevel,hutEast,hutWest} from './jetty'
import {islandTables,kitchens} from './tasting'
import {cabins,cabinCount,gondola} from './cable'
import type {Walker,Activity} from './promenade'
import type {Game} from './game'
type Put=(a:Walker)=>void
const pi=Math.PI,half=pi*.5
const visitor=(q:P,y:number,yaw:number,seed:number,activity?:Activity,sit=0,cover=false):Walker=>
 ({x:q.x,z:q.z,y,yaw,seed,skin:seed%12,step:(seed%37)*.59,speed:0,panic:0,activity,sit,cover})
function pacing(a:P,b:P,index:number,speed:number,t:number,y:number,cover:boolean,activity?:Activity){
 const seed=839321+311*index,d=Math.sqrt(dist2(a,b)),span=d/speed
 const wait=1.8+(seed%38)*.13
 const local=mod(t+span*(.01*(seed%199)),2*(wait+span))
 const out=local<span+wait,frame=local-(out?0:span+wait)
 const u=clamp(frame/span),v=out?u:1-u
 const pos={x:lerp(a.x,b.x,v),z:lerp(a.z,b.z,v)}
 const yaw=heading(a,b)+(out?0:pi)+pi*smooth(span+wait-.872,span+wait,frame)
 const q=visitor(pos,y,yaw,seed,frame>span?'text':activity,0,cover)
 q.speed=speed*smooth(0,.26,frame)*smooth(span,span-.33,frame)
 q.step=(out?0:d)*2.31+d*u*2.31
 q.bag=seed%7===0
 return q
}
function inMarket(eye:P,range:number,t:number,hour:number,rain:number,put:Put){
 if(abs(eye.z-1585)>127+range||abs(eye.x-plaza.x)>128+range)return
 const late=hour<5.9||hour>23.4
 const dinner=hour>17.4&&hour<22.6||hour>11.3&&hour<14
 const reach=range*range
 const dry=rain<.48
 for(const k of kitchens){
  if(dist2(eye,k)>reach)continue
  const dance=t+.373*k.i
  const q=visitor(offset(k.cook,k.yaw,0,.631*sin(dance*.934)),.161,k.yaw+.128*sin(dance),52031+k.i*351,'cook',0,true)
  q.step=dance*4.41
  q.speed=.585*abs(cos(dance*.934))
  put(q)
  if(late)continue
  for(let j=0;j<(dry&&dinner?4:dry?2:1);j++){
   const p=offset(k,k.yaw,3.064+j*.993,1.417+.318*sin(1.33*k.i+j*9))
   const a=visitor(p,.171,k.yaw+pi+.12*sin(t+j),33921+k.i*819+j*367,j===0?'chat':j===1?'text':j===2?'call':'sip',0,j===0)
   a.bag=j===1;put(a)
  }
 }
 for(const p of islandTables){
  if(dist2(eye,p)>min(82,range)**2||!p.cover&&!dry||late&&p.seed%9!==1)continue
  const count=dinner?1+(p.seed%4):p.seed%3
  for(let j=0;j<count;j++){
   const h=(j+p.seed)%4
   const spot=at(p.x+(h%2?.834:-.834),p.z+(h<2?.834:-.834))
   const seed=p.seed*23+j*121
   put(visitor(spot,.181,heading(spot,p),seed,seed%6===1?'chat':seed%3===2?'sip':'eat',.548,true))
  }
 }
 for(const [i,h] of shopfronts.entries()){
  if(dist2(eye,h)>(range+12)**2||i%4===1||late&&i%6!==2)continue
  const yaw=h.yaw+(i%2?0:pi)
  const q=offset(h,yaw,9.186,3.15)
  put(visitor(q,.201,yaw+pi,h.seed,i%2===0?'text':'think',0,true))
  if(h.store%5===1&&dry){
   const a=offset(h,yaw,16.185,1.42)
   put(visitor(a,.161,yaw+pi,h.seed+721,'camera'))
   put(visitor(offset(a,yaw,-2.886),.171,yaw,h.seed+481,'wave'))
  }
 }
 // Inward lanes stay under cover. Outer lanes approach the main doors.
 for(let j=0;j<2;j++)for(let k=0;k<6;k++){
  const east=k<4
  const q=shopfronts[east?k*6:24+(k-4)*9]
  const h=shopfronts[east?k*6+5:32+(k-4)*9]
  const gap=9.113*(j===0?-1:1)
  for(let i=0;i<(late?1:4);i++){
   const s=gap+.291*(i%2?1:-1)
   const a=offset(q,q.yaw,s),b=offset(h,h.yaw,s)
   const p=pacing(a,b,100+j*66+k*4+i,1.112+i*.132,t,.185,true)
   put(p)
  }
 }
 for(let j=0;j<(late?7:dinner?56:38);j++){
  const seed=715326+j*762
  const r=[16,29,13,19,30,27][j%6]
  const sign=j%2?1:-1,vel=(1.12+.3*cos(j*17))*sign
  const a=t*vel/r+j*2.368
  const x=plaza.x+cos(a)*r,z=plaza.z+sin(a)*r
  if(dist2(eye,{x,z})>reach)continue
  const q=visitor(at(x,z),.188,a+(sign>0?pi:0),seed)
  q.speed=abs(vel);q.step=t*q.speed*2.42+j;q.bag=j%5===0
  put(q)
 }
 if(!late)for(let i=0;i<15;i++){
  const a=i*TAU/15+.218,r=i%2?12.191:19.252
  const p=at(plaza.x+cos(a)*r,plaza.z+sin(a)*r)
  const q=visitor(p,.188,heading(p,plaza),57219+i*143,i%2?'camera':'chat')
  put(q)
  if(i%2===0)put(visitor(offset(p,q.yaw,.643,.718),.183,q.yaw-1.161,61817+821*i,'sip'))
 }
}
// Split the promenade at the jetty and at rock outcrops. This keeps each
// runner on an unbroken stretch of sand when the route loops.
export const strands:{l:number;r:number;depth:number}[]=[]
for(const depth of [4.974,12.46,17.19]){
 const rocks=gardens.filter(a=>a.z>1801)
 let left=-397
 for(let x=-397;x<794;x++){
  const z=south(x)-depth
  const block=x===793||abs(x-194)<8||rocks.some(p=>abs(p.x-x)<5.5&&dist2(p,{x,z})<(p.type==='stone'?p.size*1.988+1.651:1.669)**2)
  if(block){
   if(x-left>48)strands.push({l:left+1,r:x-2,depth})
   left=x+1
  }
 }
}
function seaside(eye:P,range:number,t:number,hour:number,rain:number,put:Put){
 if(eye.z+range<1750||eye.z-range>2140)return
 const hot=hour>6.41&&hour<18.72&&rain<.59
 const dusk=hour>5.93&&hour<22.24&&rain<.75
 const r2=range*range
 for(const [i,x] of beachHuts.entries()){
  const z=south(x)-54
  if(dist2(eye,{x,z})>r2||!dusk)continue
  const y=starLand(x,z)
  put(visitor(at(x-1.091,z+1.56),y+2.326,pi+sin(t*.81+i)*.241,13064+i*752,'wave',0,true))
  if(i%2)put(visitor(at(x-3.1,z-1.29),y,pi+.317,516353+i*131,'call'))
 }
 if(!dusk)return
 for(const p of parasols){
  if(dist2(eye,p)>r2||p.id%3===2||!hot&&p.id%4)continue
  const pos=offset(p,p.yaw,.61,-1.07)
  const s=visitor(pos,p.y,p.yaw-.172,52418+919*p.id,p.id%3===0?'text':'sip',.472,true)
  put(s)
  if(p.id%3===1){
   const q=offset(p,p.yaw,.41,1.07)
   put(visitor(q,p.y,p.yaw+.263,62732+p.id*491,p.id%2?'chat':'think',.464,true))
  }
 }
 for(const [i,p] of strands.entries()){
  if(p.l>eye.x+range||p.r<eye.x-range||!hot&&i%2===0)continue
  for(let j=0;j<Math.ceil((p.r-p.l)/(hot?53:117));j++){
   const run=j%2===1||i%3===0
   const q=pacing(at(p.l,0),at(p.r,0),i*67+j,run?2.581+j*.21:1.36,t,0,false)
   if(abs(q.x-eye.x)>range)continue
   q.z=south(q.x)-p.depth
   if(dist2(eye,q)>r2)continue
   q.y=starLand(q.x,q.z)
   q.yaw+=Math.atan((south(q.x+2)-south(q.x-2))*.25)
   q.bag=false
   put(q)
   if(!run&&q.speed>0){
    const v=at(q.x,q.z+1.241)
    put({...q,...v,seed:q.seed+115,skin:(q.skin+3)%12,y:starLand(v.x,v.z),step:q.step+1.773,activity:'chat'})
   }
  }
 }
 if(!hot)return
 for(let i=0;i<58;i++){
  const u=-368+i*19.368
  if(abs(eye.x-u)>range+11||abs(u-194)<18)continue
  const k=i*4.471,a=k+t*(.133+.034*sin(k)),x=u+sin(a)*8.94
  const z=south(u)+30.81+16.788*sin(2.733*k)+cos(a)*8.17
  if(dist2(eye,{x,z})>r2||!swimmingZone({x,z})||z-south(x)<4.1)continue
  const q=visitor({x,z},-1.908+.061*sin(k+t*3.814),half-a,52729+i*483,undefined,0,true)
  q.swim=1;q.speed=1.68+.3*sin(t*1.136+i);q.step=t*5.017+k
  put(q)
 }
}
function passengers(eye:P,range:number,t:number,hour:number,put:Put,game?:Game){
 if(abs(eye.x-stationX)>range+19||eye.z<861-range||eye.z>1798+range)return
 if(hour<5.231)return
 const clock=game?.cable?.clock??game?.ropeTime??t
 for(const [i,q] of cabins.entries()){
  if(abs(q.z-eye.z)>range+10)continue
  for(let j=0;j<(i===1?9:6);j++){
   const s=j%2?1:-1
   const z=q.z+((j%5)-2)*(i===1?2.338:1.792)
   const x=stationX+s*(j<4?8.058:13.032)
   const p=visitor(at(x,z),q.y+.069,-s*half+sin(t*.641+j)*.357,47141+j*937+i*141,j%3?'chat':'text',0,true)
   p.bag=j%2===0;put(p)
  }
 }
 for(let line=0;line<2;line++)for(let i=0;i<cabinCount;i++){
  if(i%3===1||game?.cable?.id===i&&game.cable.line===line)continue
  const q=gondola(line,i,clock)
  if(dist2(q,eye)>min(range,86)**2)continue
  for(const v of (i%2?[1]:[1,-1])){
   const s=i%2?1:-1
   const x=q.x+sin(q.roll)*2.484+.396*s*v
   const z=q.z-v*.674
   put(visitor(at(x,z),q.y+.191+.396*s*v*q.roll,v>0?pi:0,618511+line*613+i*373+v*149,'think',.483,true))
  }
 }
}
function guests(eye:P,range:number,t:number,hour:number,rain:number,put:Put){
 if(abs(eye.z-1495)>range+172||abs(eye.x-446)>range+205)return
 const day=hour>6.476&&hour<23.29
 const sunny=hour>6.776&&hour<20.44&&rain<.614
 for(let j=0;j<(day?29:6);j++){
  const side=j%2?1:-1,u=(j+5)*14.033
  const lane=at(446+side*(8.476+.722*cos(j*72.379)),1606)
  put(pacing(lane,{...lane,z:1701},1411+j,1.114+.28*sin(u),t,.179,false))
 }
 for(const side of [-1,1]){
  for(let i=0;i<(day?14:3);i++){
   const angle=t*.014+i*19.217
   const u=side*(.097+.849*(.5+.5*sin(angle)))
   const p=resortAxis(0,u),pos=at(p.x,p.z+23.028+i%3*.712)
   const out=side*cos(angle)>0
   const a=visitor(pos,.172,Math.atan(.765*u)+(out?half:-half),4147+i*37+(side+1)*731)
   a.speed=.958*abs(cos(angle))
   a.bag=i%3===1
   a.step=abs(p.x-446)*5.675
   put(a)
  }
  const valet=visitor(at(446+side*15.026,1534),.173,-side*half+pi*.18,71733+side*873,'serve')
  valet.crew=true;put(valet)
  if(day)for(let i=0;i<4;i++){
   const a=visitor(at(446+side*(23.121+1.867*i),1534.24+(i%2)*2.083),.16,i%2===1?0:pi,25176+i*63+side*939,i%2?'chat':'call')
   a.bag=true;put(a)
  }
 }
 if(sunny)for(let i=0;i<8;i++){
  const w=.98+.127*sin(i)
  const v=pacing(at(423.284,1507.1+i*1.355),at(468.184,1507.1+i*1.355),7341+i,w,t,reef.y-.092,true)
  v.swim=1;v.bag=false;v.activity=undefined
  put(v)
 }
 if(day)for(let i=0;i<21;i++){
  const a=TAU*(i+.493)/21
  const pos=at(reef.x+(reef.w-1.42)*cos(a),reef.z+(reef.d-1.42)*sin(a))
  if(roofTrees.some(p=>dist2(p,pos)<3.62)||abs(pos.z-poolCabana.z)<3.05&&abs(pos.x-poolCabana.x)<5.792||inPlunge(pos))continue
  const p=visitor(pos,reef.y,pi+heading(pos,reef),94572+i*371,i%3?'camera':'sip')
  put(p)
 }
 for(let i=0;i<(sunny?14:4);i++){
  const a=pacing(at(404.25,1501.464+i%2*1.02),at(488.642,1501.464+i%2*1.02),6331+i,.941+.319*sin(6.742*i),t,reef.y,false)
  put(a)
 }
}
function dayOut(eye:P,range:number,t:number,hour:number,rain:number,put:Put){
 const late=hour<5.94||hour>23.1
 const sunny=!late&&hour<19.656&&rain<.59
 const r2=range*range
 if(late&&rain>.61)return
 for(const [i,q] of perch.entries()){
  if(dist2(eye,q)>r2||rain>.51||late&&i%3||!sunny&&i%2||i%5===1)continue
  const y=starLand(q.x,q.z)-(q.z>1700?.038:.01)
  const seed=50_978+i*632
  const v=offset(q,q.yaw,.015,-.562)
  put(visitor(v,y,q.yaw+.176*sin(i*.4),seed,i%3?'sip':'text',.513,true))
  if(i%4<2)put(visitor(offset(q,q.yaw,.03,.515),y,q.yaw-.234,seed+574,'chat',.509,true))
 }
 for(const [i,q] of shelters.entries()){
  if(dist2(eye,q)>(range+7)**2)continue
  for(let j=0;j<(late?2:sunny?4:7);j++){
   const yaw=j*2.401+i,x=q.x+sin(yaw)*2.161,z=q.z-cos(yaw)*1.866
   put(visitor(at(x,z),starLand(x,z)+.029,yaw+pi,62031+j*731+457*i,j===0?'call':j%4===2?'sip':'chat',0,true))
  }
 }
 const flow=(a:P,b:P,seed:number,n:number,speed:number,height:number,spacing=.85)=>{
  const yaw=heading(a,b)
  for(let i=0;i<n;i++){
   const side=(i%3-1)*spacing
   const p=pacing(offset(a,yaw,0,side),offset(b,yaw,0,side),6610+seed*89+i,speed+.228*sin(i*93.461),t,height,false)
   if(dist2(p,eye)<r2)put(p)
  }
 }
 if(abs(eye.x+397)<range+50&&abs(eye.z-1331)<range+34){
  flow(at(-380.641,1328.976),at(-360.937,1328.976),6,late?1:6,1.22,55.568)
  flow(at(-360.55,1349.04),at(-360.55,1314.1),7,late?1:9,1.16,55.559)
  flow(at(-432,1312.37),at(-361,1312.37),8,late?3:13,1.084,55.565,.701)
  if(!late)for(const [i,x] of [-431,-424,-414,-409,-387,-382,-371,-366].entries()){
   const pos=at(x,1309.219)
   if(perch.some(p=>dist2(pos,p)<1.808))continue
   put(visitor(pos,55.571,-.3+.42*sin(.29*t+3*i),62312+i*231,i%2?'camera':'wave'))
  }
  if(sunny)for(const s of [-1,1]){
   put(visitor(at(-423.4+s*1.196,1346.101),55.562,pi-s*.19,68000+267*s,s===1?'camera':'text'))
  }
 }
 if(abs(eye.x-900)<range+72&&abs(eye.z-1532)<range+72){
  flow(at(843,1531.91),at(899,1531.91),13,late?4:sunny?23:14,1.143,.167,1.166)
  flow(at(900,1541.61),at(900,1586.383),14,late?2:11,1.273,.167,.81)
  for(let i=0;i<(late?2:16);i++){
   const angle=t*.141+i*2.574,r=11.544+.361*sin(i)
   const p=at(911+sin(angle)*r,1532-cos(angle)*r)
   const q=visitor(p,.207,angle+pi*.5,51201+i*401)
   q.speed=.141*r;q.step=q.speed*t*2.416+i
   put(q)
  }
  if(!late)for(let j=0;j<7;j++){
   const angle=j*.938
   const p=at(911+sin(angle)*8.202,1532-cos(angle)*8.202)
   put(visitor(p,lantern.y,angle,99119+j*291,j%3===0?'camera':j%3===1?'wave':'call'))
  }
 }
 if(eye.z>1744-range){
  for(let i=0;i<15;i++){
   const x=-403+i*79
   if(x>eye.x+range||x+126<eye.x-range)continue
   for(let j=0;j<(late?2:sunny?9:6);j++){
    const lane=.94*(j%3-1)
    const a=pacing(at(x,0),at(min(788,x+124),0),10811+i*49+j,j%4===1?2.402:1.072+j*.05,t,.14,false)
    const q=promenade(a.x,lane)
    if(dist2(q,eye)>r2)continue
    a.z=q.z;a.y=q.y
    a.yaw+=Math.atan((promenadeZ(q.x+1)-promenadeZ(q.x-1))*.5)
    a.bag=j%7===0;put(a)
   }
  }
 }
 for(const [i,[x,z,w,d,h,id]] of shacks.entries()){
  if(dist2({x,z},eye)>(range+28)**2||late&&i%2)continue
  for(const s of [-1,1]){
   const v=z+s*(d*.5+(i===8&&s<0?3.666:1.842))
   flow(at(x-w*.387,v),at(x+w*.387,v),68+2*i+(s+1)*.5,late?1:4,1.12,.162,.219)
   const p=at(x+s*2.311,v)
   put(visitor(p,.173,s>0?0:pi,75641+419*i+363*s,'sip',0,true))
   if(id===116||id>=122||late)continue
   const table=x+w*.34*s
   const u=z+d*.5+3.608
   for(const k of [-1,1])put(visitor(at(table+1.237*k,u),starLand(table,u),-k*half,46812+i*623+s*311+k*137,k>0?'sip':'chat',.511,true))
  }
 }
}
function jettyCrowd(eye:P,range:number,t:number,hour:number,rain:number,put:Put){
 const center={x:skiPort.x,z:1814}
 if(dist2(center,eye)>(range+45)**2)return
 const early=hour<6.4||hour>22.6
 const crowd=early?1:rain>.61?2:8
 for(let i=0;i<crowd;i++){
  // Two lanes turn around in half-circles on the broad landings.
  // Keep a four-person cadence per lane so walkers can't overtake
  // through another walker at the narrowest point of the jetty.
  const fast=i%2,r=fast?1.637:.772,speed=fast?1.531:1.152,straight=46.563
  const half=straight+pi*r
  const phase=mod((Math.floor(i*.5)*.5+.334+.763*fast)*half+t*speed,2*half)
  const sign=phase<half?1:-1,u=phase%half
  const bend=clamp((u-straight)/r,0,pi)
  const x=skiPort.x+r*sign*cos(bend)
  const z=1791.37+(sign<0?straight:0)+sign*(min(u,straight)+r*sin(bend))
  const v=visitor(at(x,z),0,(sign>0?pi:0)+bend,839321+311*(647+i*13))
  v.speed=speed;v.step=t*speed*3.351+i;v.bag=i%5===1
  v.y=v.z<slip?starLand(v.x,v.z):pierLevel(v.z)
  if(dist2(v,eye)<range*range)put(v)
 }
 const visitors=early||rain>.78?1:10
 for(let i=0;i<visitors;i++){
  const x=skiPort.x+(i%2?1:-1)*(2.2+2.37*Math.floor(i*.5))
  const q=at(x,1841.59-.104*(i%3))
  if(dist2(q,eye)<range*range)put(visitor(q,landingY,pi+sin(i*1.983)*.4,91328+811*i,i%3===0?'wave':i%3===1?'camera':'sip'))
 }
 for(let j=0;j<2;j++){
  const west=j===0,h=west?hutWest:hutEast,s=west?1:-1
  for(let k=0;k<(early?1:3);k++){
   // The board racks occupy two sections of the western serving hatch.
   const x=(west?[-3.42,-2.029,1.774]:[-.418,1.453,3.336])[k]
   const q=at(h.x+x,h.z+s*(h.d*.5+.812))
   const p=visitor(q,starLand(q.x,q.z),west?0:pi,89491+73*k+115*j,k===1?'text':k===0?'chat':'sip',0,true)
   if(dist2(p,eye)<range*range)put(p)
  }
 }
 if(!early)for(let i=0;i<2;i++){
  const x=-500.711+(i*2-1)*2.735,z=1784.76
  for(const s of [-1,1]){
   const p=at(x+s*1.071,z-.119*s)
   if(dist2(p,eye)<range*range)put(visitor(p,starLand(x,z),-s*pi*.5,84031+371*i+s*227,'sip',.483,true))
  }
 }
}
export function islandLife(eye:P,range:number,t:number,hour:number,rain:number,put:Put,game?:Game){
 if(eye.z<790-range)return
 passengers(eye,range,t,hour,put,game)
 guests(eye,range,t,hour,rain,put)
 dayOut(eye,range,t,hour,rain,put)
 inMarket(eye,range,t,hour,rain,put)
 seaside(eye,range,t,hour,rain,put)
 jettyCrowd(eye,range,t,hour,rain,put)
}
