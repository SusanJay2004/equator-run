import {Vector3} from 'three'
import {B} from '../../src/sg/cut'
import {JOINTS} from './actor'
import {goldenShoe} from '../../src/sg/island'
import {unitHash} from '../../src/sg/atlas'
import {gait,type Walker} from '../../src/sg/parade'
import {seaLevel} from '../../src/sg/ground'
import {swimRate} from '../../src/sg/crawl'
import {cape,fieldPoint} from '../../src/sg/cape'
import {byId,landing} from '../../src/sg/places'
import {offset,heading} from '../../src/math'
import type {Driver} from './driver'
import {doorsAround,placeOf,type Place} from '../../src/sg/doorways'
import {clearLanding} from '../../src/sg/street/landing'
import {canStand} from '../../src/sg/street/plan'

/** Deterministic wardrobe and contact sheets for the offscreen renderer.
 * These fixtures are never appended to the player's actual population. */
export class Lineup{
 private people:Walker[]=[]
 private take=-1
 private panel=-1
 private iteration=0
 private building=-1
 private opened=0
 scene(g:Driver,take:number){
  if(take>=1130&&take<=1134){
   if(this.take!==take){
    const point=fieldPoint(3.1,58)
    const target=take===1134?landing(byId('coast')!):{point,mode:'foot' as const,y:cape.y+.04,yaw:cape.yaw}
    g.i.sky.setTime('hold',14.37);g.i.sky.weather='clear'
    if(!g.enter(target))throw Error('Crowd test location')
    if(take===1134){g.i.p.mode='foot';g.i.p.place(g.i.p.pose());g.i.sync()}
   }
   return
  }
  if(take>=720&&take<752){
   const next=Math.max(0,Math.min(7,Math.floor((++this.iteration-102)/36)))
   if(next!==this.panel){
    g.warp++
    this.panel=next
   }
   return
  }
  if(take>=700&&take<716){
   const k=Math.max(0,Math.min(7,Math.floor((++this.iteration-138)/52)))
   if(k!==this.panel){
    g.warp++
    this.panel=k
    const i=g.i
    i.active=take%4
    if(take>=704){
     i.sky.weather=take>=712?'rain':take>=708?'after':'clear'
     i.sky.setTime('hold',take>=712?18.95:take>=708?21.96:16.27)
     i.sky.step(i.p,0,Date.now(),true)
    }
   }
   return
  }
  if(take<60||take>99)return
  const {i}=g
  if(this.building!==take){
   this.building=take
   const target:Place[]=['cafe','restaurant','bookshop','fashion','tech','apothecary','gallery','hotel','lobby','apartment']
   const kind=target[take%10]
   const visited=new Set<string>()
   let found=false
   for(const radius of [143,402,1354,2800]){
    for(const d of doorsAround(i.atlas,goldenShoe,radius)){
     if(placeOf(d)!==kind||visited.has(d.id))continue
     visited.add(d.id)
     if(kind==='apartment'&&d.floor<4)continue
     if(!g.enter({point:d,y:d.y,yaw:d.yaw+Math.PI,mode:'foot'}))continue
     const landing=clearLanding(i,d)
     if(!landing)continue
     i.p.place(landing)
     i.follow.set(landing.yaw)
     i.sync(false)
     if(g.threshold()?.id!==d.id)continue
     found=true
     break
    }
    if(found)break
   }
   if(!found)throw Error('No usable '+kind+' in survey')
   this.opened=0
  }
  const frame=++this.opened
  if(frame===3)g.key('E')
  if(frame===4&&!g.room)throw Error('Entering '+take)
  if(frame===7&&g.room){
   const room=g.room
   if(take>=70&&take<80){
    room.first=true
    room.yaw=Math.PI-.24
    room.pitch=-.024
    const a=room.plan
    for(let t=a.depth*.693;t>3;t-=.24)if(canStand(a,0,-t)){
     room.position.x=0;room.position.z=-t;break
    }
    g.warp++
   }
   if(take>=80&&take<90){
    if(room.plan.lift){
     Object.assign(room.position,room.plan.lift)
     g.key('E')
    }else if(room.plan.host){
     const h=room.plan.host
     const options=room.plan.vistas.filter(v=>canStand(room.plan,v.x,v.z))
     const score=(v:{x:number,z:number})=>Math.hypot(h.x-v.x,h.z-v.z)
     const best=options.sort((a,b)=>score(a)-score(b))[0]
     if(best){
      Object.assign(room.position,best)
      room.yaw=Math.atan2(h.x-best.x,best.z-h.z)
      room.pitch=-.059;room.first=true
      g.key('E');g.warp++
     }
    }
   }
  }
  if(take>=90&&frame===18)g.key('Escape')
  if(take>=90&&frame===19&&g.room)throw Error('Exiting '+take)
 }
 arrange(g:Driver,take:number){
  // Exercise the civilian and service rigs in the same pass as everyday
  // residents, including their actual wardrobe, skin materials and LOD.
  if(take>=1130&&take<=1134){
   const k=take-1130,swim=k===4,group=k===3,velocity=[1.34,5.12,6.59,5.7,1.537][k]
   const {p}=g.i,yaw=cape.yaw
   if(this.take!==take){
    this.take=take
    this.iteration=0
    this.people=(group?[6,8,3,14]:[[0],[8],[13],[0],[9]][k]).map((style,n)=>({
     x:p.x,y:swim?seaLevel:p.y,z:p.z,yaw,style,look:0,seed:543+409*n+k*167,
     phase:0,speed:velocity,officer:style===8,swim:swim?1:0
    }))
   }
   const t=++this.iteration/60
   const origin=offset(p,yaw,(t-4.5)*velocity,0)
   for(const [n,person] of this.people.entries()){
    const at=offset(origin,yaw,group?-.77*Math.abs(n-1):0,group?(n-1.5)*1.16:0)
    person.x=at.x;person.z=at.z
    person.phase=t*(swim?swimRate(velocity):gait(person,velocity))+n*1.43
   }
   const along=swim?.54:group?4.53:k===2?1.42:0
   const lateral=swim?2.83:group?1.27:k===2?-3.01:3.38
   const eye=offset(origin,yaw,along,lateral),az=heading(eye,origin)
   const y=this.people[0].y+(swim?.43:1.04)
   g.lens.set([-eye.z*100,eye.x*100,y*100,az,swim?-.117:-.038,0,group?33:36])
   return this.people
  }
  if(take>=720&&take<752){
   const k=this.panel,m=g.resolve(take%4),s=m.actor.scale
   const h=[.92,1.04,1.327,1.327,1.387,.795,1.202,.941][k]*s
   const d=[2.807,2.95,1.201,1.254,1.186,1.076,1.695,1.524][k]*s
   const a=[.09,2.887,.64,3.216,-1.66,2.232,1.207,1.838][k]
   const rise=[.139,.112,.117,.083,.002,-.103,.149,.04][k]*s
   if(k>=6){
    g.rig.set(m.sample({clock:1.312,phase:k===6?5.198:1.18,speed:k===6?8.27:0,
     street:k===6,seated:k===7?1:0,rest:k===7?1:0}))
    if(k===7)g.place[2]+=(.602-.337*s)*100
   }
   g.lens.set([g.place[0]+100*Math.cos(a)*d,g.place[1]+100*Math.sin(a)*d,g.place[2]+100*(h+rise),
      a+Math.PI,-Math.atan2(rise,d),0,k<2?37.44:k>5?41.44:31.78])
   return []
  }
  // Film at steps 174, 226, ... The first 36 simulation steps after each
  // cut are discarded to settle hair and temporal sample history.
  if(take>=700&&take<716){
   const k=this.panel,m=g.resolve(take%4),a=m.actor
   const angle=[.051,.767,1.486,2.45,-1.118,-.269,.21,-.052][k]
   const yaw=(take>=704?g.i.p.yaw:0)+angle
   const h=[.073,.052,.034,.085,.121,.029,.129,.063][k]
   const d=[.919,.926,.799,.964,.878,.649,.616,.571][k]
   const s=a.scale
   const crown=a.group.worldToLocal(a.flex[B.crown].getWorldPosition(new Vector3())).multiplyScalar(s)
   const az=take>=704?g.i.p.yaw:0,dx=Math.cos(az),dz=Math.sin(az)
   const x=g.place[1]/100+dx*crown.x-dz*crown.z
   const z=-g.place[0]/100+dz*crown.x+dx*crown.z
   const y=g.place[2]/100+crown.y+h*s
   const rise=[.011,.042,.023,.097,.066,.018,.007,-.012][k]
   g.lens.set([-(z-Math.cos(yaw)*d)*100,(x+Math.sin(yaw)*d)*100,(y+rise)*100,yaw+Math.PI,-Math.atan2(rise,d),0,k>=5?21.78:26.31])
   const offset=JOINTS*7
   g.rig[offset]=k===6?1:0
   g.rig[offset+1]=k===7?.825:0
   g.rig[offset+2]=k===5?.746:k===7?.373:.097
   return []
  }
  // A silent three-quarter camera watches a separate greeting partner.
  // Keep the lens fixed while the actor's eyes find the partner or phone.
  if(take>=820&&take<852){
   const detail=take>=836
   const {p}=g.i,yaw=goldenShoe.yaw,style=detail?8+(take-836)%8:take-820
   const x=Math.sin(yaw),z=-Math.cos(yaw)
   const reading=style>=8
   if(this.take!==take){
    this.take=take
    this.iteration=0
    let seed=197+style*401
    while(Math.floor(unitHash(seed+19419)*8)%8!==(style>>1))seed++
    const lateral=style%4<2?1.05:-1.05
    this.people=[{x:p.x+x*1.88-z*lateral,z:p.z+z*1.88+x*lateral,y:p.y,
      seed,yaw:yaw+Math.PI,speed:0,style,phase:.31,look:.002,phone:reading}]
   }
   const actor=this.people[0]
   const t=++this.iteration/60
   if(!reading&&t>=1.49&&t<=4.25)actor.response={
    kind:'hello',age:t-1.49,duration:2.76,delay:0,home:actor,source:p,direction:0,turn:1,
    power:0,distance:0,air:0,lift:0,vx:0,vz:0,wait:0,speed:0,look:0
   }
   else actor.response=undefined
   const size=(.955+.107*unitHash(actor.seed+28))*(style%2?.991:1.061)
   const az=yaw+(detail?(take>=844?2.289:.489):reading?.748:0)
   const r=detail?.822:reading?1.44:1.312
   const focus=detail?.351*size:0
   const cx=actor.x-r*Math.sin(az)-focus*x,cz=actor.z+r*Math.cos(az)-focus*z
   const height=actor.y+size*(detail?1.188:reading?1.366:1.492)
   g.lens.set([-cz*100,cx*100,height*100,az,0,0,detail?33.2:reading?29.7:18.1])
   return this.people
  }
  if(take<20||take>49)return []
  const {p}=g.i,yaw=goldenShoe.yaw
  const x=Math.sin(yaw),z=-Math.cos(yaw)
  const wide=take===24||take===25
  const alone=take>=30
  const range=alone?1.72:wide?3.65:2.77
  const lens=alone?19:wide?39:27.6
  const height=alone?1.531:wide?1.18:1.386
  if(this.take!==take){
   this.take=take
   this.people=[]
   for(let n=0;n<(alone?1:4);n++){
    const style=wide&&n===0?(take===24?8:15):alone?(take-30)%16:((take-20)*4+n)%16
    let seed=197+style*401
    while(Math.floor(unitHash(seed+19419)*8)%8!==(style>>1))seed++
    const lateral=(alone?0:n-1.5)*(wide?1.018:.553)
    const along=range+.14*Math.abs(lateral)
    this.people.push({
     x:p.x+x*along-z*lateral,y:p.y,z:p.z+z*along+x*lateral,
     seed,yaw:yaw+Math.PI+Math.atan(lateral/along)*.897,speed:0,style,phase:0,look:0,
     officer:wide&&n===0,role:wide&&n===0?'security':undefined,
     phone:wide&&n===1,umbrella:wide&&n===3
    })
   }
  }
  g.camera.position.set(p.x,p.y+height,p.z)
  g.camera.rotation.set(0,-yaw,0,'YXZ')
  g.lens.set([-p.z*100,p.x*100,(p.y+height)*100,yaw,0,0,lens])
  return this.people
 }
}
