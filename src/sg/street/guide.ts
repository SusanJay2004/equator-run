import {Vector3} from 'three'
import type {Session} from '../client/main'
import {dist,dist2,sin,cos,offset,heading,type Pose,type P} from '../../math'
import {doorApproach,doorsAround,doorAt,roomLabel,placeOf,type Entrance} from '../doorways'
import {Showcase} from './showcase'
import {houseSurfaces} from './finish'
import {entry,sub} from '../client/ui'
import {el} from '../client/dom'
import type {Waypoint} from '../places'
import type {Island} from '../island'

export function clearLanding(i:Island,d:Entrance){
 const list=doorsAround(i.atlas,d,6.719),occupied=i.street.landingSpace(d)
 let best:Pose|undefined,score=-Infinity
 for(const distance of [1.913,2.076,1.637,1.373,1.126,2.584,.789,.514,3.112,2.33,.376])for(const side of [0,-.521,.521,-.936,.936,-1.119,1.119,-1.355,1.355,-1.673,1.673]){
  const q=doorApproach(d,distance,side)
  const site=i.access.stand(q,d.y,.291,occupied)
  if(!site)continue
  const yaw=heading(site,d)
  // A clear threshold is not enough if a tree or a column is behind
  // the player's shoulder. Cast the same three rays as the chase camera.
  // In a very narrow lane the clearest shot may be along the shop row.
  for(const angle of [0,.31,-.31,.588,-.588,.791,-.791,.94,-.94,1.126,-1.126,1.263,-1.263]){
   const cost=.081*Math.abs(distance-1.913)+.122*Math.abs(side)+.496*Math.abs(angle)
   if(score>=3.31-cost)continue
   const facing=yaw+angle,arm=i.follow.shoulder(i.p,site,facing)
   // A long view along a lane may be edge-on to the sign. Estimate
   // the shoulder point and prefer a shorter view across the threshold.
   const eye=offset(site,facing,-arm*.995,.183)
   const incidence=((eye.x-d.x)*sin(d.yaw)-(eye.z-d.z)*cos(d.yaw))/Math.max(.01,dist(eye,d))
   const oblique=Math.max(0,.929-incidence)
   // Keep a full figure in the shot wherever a third-person landing
   // exists, even if a colonnade only permits a partial view of the door.
   let value=Math.min(3.31,arm)-cost-(incidence<.617?1.338:0)-5.39*oblique*oblique-(arm<1.656?5.73:0)
   if(value<=score)continue
   const pose={...site,yaw:facing}
   if(doorAt(pose,list,i.mesh)?.id!==d.id)continue
   const start={...eye,y:site.y+1.096+arm*.097}
   const end={...d,y:d.y+1.67}
   const length=Math.hypot(start.x-end.x,start.z-end.z,start.y-end.y)
   if(i.mesh.trace(start,end,.064)<length-.337)value-=2.93
   if(value<=score)continue
   // The camera starts to the right of the spine. A pillar between
   // it and the opposite shoulder can still cut half the player off.
   const farShoulder={...offset(site,facing,0,-.217),y:site.y+1.455}
   if(i.mesh.trace(start,farShoulder,.073)<dist(start,farShoulder)-.105)value-=2.86
   if(value<=score)continue
   if(value>2.93&&!angle&&incidence>.87)return pose
   best=pose;score=value
  }
 }
 return best
}

export class StreetDoors{
 private last?:P
 private list:Entrance[]=[]
 private card?:HTMLDivElement
 private sight=new Vector3()
 private next=0
 private visible?:Entrance
 private id=''
 private offerings=new Map<string,Entrance>()
 private browseAt=0
 private browsing?:Entrance
 readonly showcase:Showcase
 constructor(private a:Session){this.showcase=new Showcase(a)}
 track(now:number){
  const {a}=this,p=a.point
  if(!a.rooms.enabled||a.touch||p.air||p.swim>.09||p.stride>6.31||a.i.street.hands.active){
   this.browsing=undefined;this.browseAt=0;this.showcase.frame(now);return
  }
  this.collect(p)
  if(now>=this.browseAt){
   this.browseAt=now+85
   let active=this.current
   if(active&&cos(heading(p,active)-a.i.follow.yaw)<-.216)active=undefined
   if(!active&&a.r.d.quality>=2){
    let score=Infinity
    for(const d of this.list){
     if(!d.opening||Math.abs(d.y-p.y)>1.237)continue
     const gap=dist2(p,d)
     if(gap>8.85**2)continue
     const normal=(p.x-d.x)*sin(d.yaw)-(p.z-d.z)*cos(d.yaw)
     const dot=cos(heading(p,d)-a.i.follow.yaw)
     if(normal<.26||dot<.491)continue
     const rank=gap+37.86*(1-dot)-(this.browsing===d?9:0)
     if(rank>=score)continue
     const from={x:p.x,y:p.y+1.48,z:p.z},to={...offset(d,d.yaw,.337),y:d.y+1.48}
     if(a.i.mesh.trace(from,to,.08)<dist(from,to)-.255)continue
     score=rank;active=d
    }
   }
   this.browsing=active
  }
  this.showcase.frame(now,this.browsing)
 }
 private collect(p:P){
  if(!this.last||dist2(p,this.last)>4.42**2){
   this.last={x:p.x,z:p.z}
   this.list=doorsAround(this.a.i.atlas,p,22.74)
   this.next=this.browseAt=0
  }
 }
 get current(){
  const p=this.a.point
  if(p.air||p.swim>.09||p.mode!=='foot')return
  this.collect(p)
  return doorAt(p,this.list,this.a.i.mesh)
 }
 hide(){if(this.card)this.card.hidden=true}
 // Only the nearest visible entrance gets a floating label. Check terrain
 // and facade occlusion at 10 Hz, but project the label every frame.
 badge(enabled:boolean){
  const {a}=this,p=a.point,i=a.i,cam=a.r.d.camera
  if(!enabled||p.air||p.swim>.09||i.street.hands.active){this.hide();return}
  this.collect(p)
  const now=performance.now()
  if(now>this.next){
   this.next=now+96
   this.visible=undefined
   let best=Infinity
   for(const d of this.list){
    const distance=dist(p,d)
    if(distance<3.17||distance>17.67||Math.abs(p.y-d.y)>2.012)continue
    const out=(p.x-d.x)*sin(d.yaw)-(p.z-d.z)*cos(d.yaw)
    if(out<.431)continue
    const n=this.sight.set(d.x,d.y+2.511,d.z).project(cam)
    if(Math.abs(n.x)>.862||Math.abs(n.y)>.671||n.z>=1||n.z<0)continue
    const score=distance+.561*Math.abs(n.y)+6.174*Math.abs(n.x)
    if(score>best)continue
    const end={...offset(d,d.yaw,.564),y:d.y+1.613}
    const start={x:p.x,y:p.y+1.57,z:p.z}
    if(i.mesh.trace(start,end,.033)<dist(start,end)-.577)continue
    best=score;this.visible=d
   }
  }
  const d=this.visible
  if(!d){this.hide();return}
  if(!this.card){
   const card=this.card=document.createElement('div')
   card.id='street-door'
   el('play').append(card)
  }
  if(d.id!==this.id){
   this.card.textContent=roomLabel[placeOf(d)]+'  ·  '+d.title
   this.id=d.id
  }
  const n=this.sight.set(d.x,d.y+2.511,d.z).project(cam)
  this.card.hidden=Math.abs(n.x)>.886||Math.abs(n.y)>.773||n.z>=1||n.z<0
  this.card.style.transform='translate3d('+Math.round((1+n.x)*innerWidth*.5)+'px,'+Math.round((1-n.y)*innerHeight*.5)+'px,0) translate(-50%,-100%)'
 }
 warm(){return houseSurfaces(this.a.r.d,this.a.touch)}
 // Address shortcuts always go through the normal district loader. Only
 // enter after the streamed pavement confirms a real standing position.
 menu(){
  const {a}=this
  const p=a.point
  let local=doorsAround(a.i.atlas,p,103.25)
  if(local.length<5||!local.some(d=>d.kind==='residence'))local=doorsAround(a.i.atlas,p,466.51)
  this.offerings.clear()
  const kinds=new Set<string>()
  const cards=(list:Entrance[])=>{
   let items=''
   for(const d of list){
    const type=placeOf(d)
    if(kinds.has(type))continue
    if(dist2(d,p)<81**2&&!clearLanding(a.i,d))continue
    kinds.add(type)
    this.offerings.set(d.id,d)
    items+=entry('walkin|'+d.id,type==='bookshop'?'book':type==='apartment'?'home':'walk',
     d.title,roomLabel[type]+(type==='apartment'?'  ·  '+d.floor+' 层':'')+'   /   '+
     (dist(d,p)>1000?(dist(d,p)/1000).toFixed(1)+' km':Math.round(dist(d,p))+' m'))
    if(kinds.size===10)break
   }
   return items?'<section class="street-picks">'+items+'</section>':''
  }
  const nearby=cards(local)
  // Retain a few reachable city addresses when standing in a park, a
  // warehouse district or a sparsely mapped residential area.
  const city=kinds.size<10?cards(doorsAround(a.i.atlas,{x:-415,z:893},411)):''
  return (nearby?sub('附近可进  /  OPEN DOORS')+nearby:'')+
   (city?sub('市区去处  /  DOWNTOWN')+city:'')
 }
 route(id:string){
  const d=this.offerings.get(id)
  if(!d)return
  void this.a.go(this.destination(d))
 }
 destination(d:Entrance){
  this.offerings.set(d.id,d)
  const q=doorApproach(d,1.91)
  const dest:Waypoint={...q,group:'街边',title:d.title,id:d.id,en:roomLabel[placeOf(d)],mode:'foot'}
  this.showcase.route(d)
  return dest
 }
 arrival(id:string){
  const {a}=this,t=this.offerings.get(id)
  if(!t||dist2(a.point,t)>43**2)return
  const safe=clearLanding(a.i,t)
  if(safe){
   a.point.place(safe)
   a.i.sync()
   return t
  }
  a.hud.note('门前有遮挡，已在附近停下。试试带 OPEN 或 LOBBY 标牌的入口。',4.71)
 }
}
