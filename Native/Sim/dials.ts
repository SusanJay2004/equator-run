import type {Driver} from './driver'
import {clamp,dist,dist2,wrap,type P} from '../../src/math'
import {cars} from '../../src/motion'
import {seaSurface} from '../../src/sg/coastline'
import {currentStreet} from '../../src/sg/access'
import {deckVisit,parkedView} from '../../src/sg/baySpace'
import {roadLabel} from '../../src/sg/mapInk'
import {label} from '../../src/club'
import {castStyles} from '../../src/sg/costume'
import {metres,places,compass} from '../../src/sg/places'
import {stationAt} from './excursion'
import {roomLabel,placeOf} from '../../src/sg/doorways'
import {hhmm} from '../../src/sg/climate'
import type {Moment} from '../../src/sg/moment'

const feed={gauge:'雨量站',forecast:'分区预报',local:'自定',offline:'离线模拟'}
const roomKey={exit:'出门',down:'回大堂',lift:'上楼看房',greet:'打招呼','':''}
const round=(n:number)=>Math.round(n*10)/10

/** Bounded perpendicular error in world metres. Retain junctions even
 * on very long routes; the same outline is used on the dash and atlas. */
export function outline(path:readonly P[],start=0,error=1.21){
 if(path.length<=start)return []
 const last=path.length-1,keep=new Uint8Array(path.length)
 keep[start]=keep[last]=1
 const stack=[start,last]
 while(stack.length){
  const hi=stack.pop()!,lo=stack.pop()!
  const a=path[lo],b=path[hi],dx=b.x-a.x,dz=b.z-a.z,inv=1/(dx*dx+dz*dz||1)
  let best=error*error,k=-1
  for(let j=lo+1;j<hi;j++){
   const x=path[j].x-a.x,z=path[j].z-a.z
   const t=clamp((x*dx+z*dz)*inv),v=(x-t*dx)**2+(z-t*dz)**2
   if(v>best){best=v;k=j}
  }
  if(k!==-1){
   keep[k]=1
   stack.push(lo,k,k,hi)
  }
 }
 const a:number[]=[]
 for(let j=start;j<path.length;j++)if(keep[j])a.push(round(path[j].x),round(path[j].z))
 return a
}
export function location(g:Driver){
 const i=g.i,p=i.p
 if((p.mode==='foot'||p.mode==='car')&&deckVisit(p))return label(parkedView(p))
 let road=p.mode==='car'||p.mode==='foot'?currentStreet(i.r,p).road?.name:undefined
 if(!road&&p.mode!=='boat')road=i.atlas.distanceToStreet(p.x,p.z,p.flying?164:32,s=>s.kind<5&&!(s.flags&32)&&!!s.name).road?.name
 const near=places.reduce((a,b)=>dist2(p,a)<dist2(p,b)?a:b)
 if(!road&&p.x< -24018&&p.x> -26018&&p.z>=4150&&p.z<4600)road='Tuas Port'
 if(!road&&dist2(p,near)<(p.mode==='foot'?94:197)**2)road=near.title
 if(p.mode==='foot'&&dist2(p,near)<20**2&&near.mode==='foot')road=near.title
 return road?roadLabel(road):p.mode==='boat'?'新加坡水域':i.sky.snap.area||'SINGAPORE'
}

export class Dials {
 private road=''
 private next=0
 private sector=-1
 private ride=''
 private neighbour=false
 private source?:readonly P[]
 private line:number[]=[]
 private index=-1
 private guidance(g:Driver){
  const {nav:n,i}=g,goal=n.goal
  if(!goal)return
  const d=dist(i.p,goal)
  const angle=n.turn,cue=!!(n.next&&!n.final)
  const r=n.final?undefined:n.route?.path
  if(this.source!==r||this.index!==n.index){
   this.source=r;this.index=n.index
   this.line=r?outline(r,n.index+1):[]
  }
  const desc=d<7?'已抵达':cue?metres(n.cue)+(Math.abs(angle)>2.415?' 掉头':angle>0?' 右转':' 左转'):(n.foot?'步行 ':'')+metres(n.left)
  return {x:goal.x,z:goal.z,title:goal.title,desc,sub:cue?roadLabel(n.next)+'    '+metres(n.left):goal.title,
   angle:wrap(n.course-g.lens[3]),distance:metres(d),turn:cue?angle:0,final:n.final,
   path:r?[round(n.snap.x),round(n.snap.z),...this.line,round(goal.x),round(goal.z)]:[round(goal.x),round(goal.z)]}
 }
 frame(g:Driver,task:Moment=g.tour?.status()??g.shifts.run?.status()??g.career.status(),crew:{x:number;z:number}[]=[],presented?:{y:number;heave:number;speed:number}){
  const {i,room}=g,{p,active,sky,street}=i
  const {hands}=street,foot=p.mode==='foot'
  const door=g.threshold(),stop=stationAt(g)
  const status=sky.snap,mode=p.mode
  // Use the same interpolated frame as FleetFrame and the altimeter.
  // Cockpit axes and ground clearance remain independent of sea level.
  const aircraft=mode==='plane'||mode==='heli'?presented??p:undefined
  const speed=aircraft?Math.round(Math.abs(Math.fround(aircraft.speed))*3.6):p.kmh
  const height=aircraft?Math.max(0,Math.round(aircraft.y+aircraft.heave-seaSurface)):p.y
  if(this.sector!==g.warp||i.clock>=this.next){
   this.sector=g.warp;this.next=i.clock+.154
   this.road=location(g)
   const c=foot&&!p.air&&!room?i.nearest():undefined
   this.ride=c?('mode' in c?'乘坐 ':c.damage&&c.damage.empty&1?'驾驶 ':'抢下 ')+(cars[c.model]?.cn||'附近车辆'):''
   this.neighbour=foot&&!room&&!!i.street.neighbour()
  }
  let key='',use=''
  if(g.career.custody||i.takeover){use='';key=''}
  else if(room){
   use=roomKey[room.action];key='E'
  }else if(stop){use=stop.title;key='E'}
  else if(task.prompt){
   const edge=/^(Enter|Space|Esc|Shift|[A-Z1-4])\s+(.+)$/.exec(task.prompt)
   key=edge?.[1]??(g.tour&&/^(按|充能|尾奏|松开|蓄力|已|抢|转身|对方|玩家|你　)/.test(task.prompt)?'': 'E')
   use=edge?.[2]??task.prompt
  }
  else if(g.tour){use='';key=''}
  else if(door){use=door.title+'    '+roomLabel[placeOf(door)];key='E'}
  else if(foot&&!hands.drawn&&this.neighbour){use='打招呼';key='E'}
  else if(foot&&this.ride){use=this.ride;key='F'}
  else if(!foot&&p.kmh<5){use=mode==='car'?'下车':mode==='boat'?'下船':'离开驾驶舱';key='F'}
  const heading=g.lens[3]
  const marks:number[]=[]
  for(const q of task.markers||[])marks.push(round(q.x),round(q.z),q.id.startsWith('pursuit')?1:3)
  if(g.career.patrol.heat)for(const w of street.responders)marks.push(round(w.x),round(w.z),1)
  for(const q of crew)marks.push(round(q.x),round(q.z),4)
  for(const c of i.parked)marks.push(round(c.x),round(c.z),2)
  return {
   time:hhmm(sky.hour),climate:status.label,source:status.source,origin:feed[status.source],
   zone:sky.mode==='sg'?'SGT':sky.mode==='hold'?'定时':'加速',area:status.area,
   name:castStyles[active].name,tag:castStyles[active].tag,
   vehicle:mode==='car'?cars[p.model]?.name||'CAR':mode==='boat'?'MAKO':mode==='heli'?'SWIFT H6':mode==='plane'?'PETREL P-48':'',
   speed,hp:p.durability,boost:p.boost,boosting:p.boosting,
   gear:mode==='boat'?'S':mode==='heli'?'H':mode==='plane'?'P':p.gear<0?'R':String(p.gear),
   rpm:clamp(mode==='heli'?p.kmh/303:mode==='boat'?p.kmh/140:p.rpm),height,
   x:g.place[1]/100,z:-g.place[0]/100,yaw:room?heading:p.yaw,heading,
   scorecard:g.tour?.scorecard,quietRadar:!!g.career.custody||g.tour?.quietRadar,road:this.road,bearing:compass(heading),heat:task.heat??g.career.patrol.heat,
   hint:g.note,cash:g.save.profile.money,camera:i.follow.mode,
   rotary:hands.weapon==='rotary',spin:hands.spin,armed:!room&&hands.drawn,aim:!room&&hands.aiming,
   key,use,marks,nav:g.career.custody?undefined:this.guidance(g),task:{...task,markers:undefined}
  }
 }
}
