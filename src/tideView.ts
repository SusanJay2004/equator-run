import * as T from 'three'
import {PLAYER} from './layers'
import {berth,decks} from './liner'
import {clamp,cos,lerp,max,min,mix,offset,sin,smooth,TAU} from './math'
import {ArrowTrail} from './deckBoard'
import {DeckRoute,type Step} from './deckRoute'
import type {Batch} from './geometry'
import type {RaidCamera} from './tideLens'
type Game={p:Driver;t:number;tide?:TideRaid|null;prefs:{shake:boolean}}
type City={
 cam:RaidCamera;arrowLayer?:number;actorLayer?:number
 display:{camera:T.PerspectiveCamera;mat:T.ShaderMaterial;model(b:Batch):T.Mesh;scene:T.Object3D}
 people:{gripPoint:T.Vector3;otherHand:T.Vector3}
}
import type {Motor as Driver} from './motion'
import type {TideRaid} from './tide'
import {tripwires} from './undertow'
import {aimTime,chargeTime,clipCover,type Vec,type Wardens} from './wardens'
import type {Breakwater} from './breakwater'
import {colors as c,RaidLight} from './raidLight'
import {raidLens} from './tideLens'
import {buoy,fans,gramophone,stylus,master,projector,pulseFork,trigger,wardenBody,deckPlayer} from './raidModels'

class Aircraft{
 body:T.Mesh
 propellers:T.Mesh[]=[]
 constructor(nonElite:T.Mesh,fan:T.Mesh){
  this.body=nonElite.clone()
  for(const sx of [-1,1])for(const sz of [-1,1]){
   const m=fan.clone();this.body.add(m)
   m.position.set(sx*.814,0,sz*.713);this.propellers.push(m)
  }
 }
 pose(t:number,p:Vec,yaw:number,size:number,geom:T.BufferGeometry,roll:number,pitch:number){
  const b=this.body
  b.visible=true;b.geometry=geom
  b.position.set(p.x,p.y,p.z)
  b.rotation.set(pitch,-yaw,roll,'YXZ');b.scale.setScalar(size)
  this.propellers.forEach((m,i)=>m.rotation.y=t*73*(i%2?-1:1))
 }
}
export class TideView{
 group=new T.Group()
 light=new RaidLight()
 private aircraft:Aircraft[]=[]
 private low:T.Mesh
 private elite:T.Mesh
 private console:T.Mesh
 private disc:T.Mesh
 private stylus:T.Mesh
 private stage:T.Mesh
 private trip:T.Mesh
 private fork:T.Mesh
 private buoys:T.Mesh[]=[]
 private trail:ArrowTrail
 private graph?:DeckRoute
 private last=''
 private eta=-1
 course:Step[]=[]
 constructor(private city:City){
  const d=city.display
  this.low=wardenBody().mesh(d.mat)
  this.elite=wardenBody(true).mesh(d.mat)
  const fan=fans().mesh(d.mat)
  this.trail=new ArrowTrail(city)
  this.fork=pulseFork().mesh(d.mat);this.fork.layers.set(PLAYER)
  this.console=gramophone().mesh(d.mat)
  this.console.position.set(deckPlayer.x,deckPlayer.y,deckPlayer.z)
  this.console.rotation.y=-Math.PI*.5
  this.console.scale.set(.621,1,.621)
  this.stylus=stylus().mesh(d.mat)
  this.stylus.position.set(.428,1.464,-.262);this.console.add(this.stylus)
  this.disc=master().mesh(d.mat)
  this.disc.scale.set(.476,.48,.476)
  this.stage=projector().mesh(d.mat)
  this.trip=trigger().mesh(d.mat)
  this.group.add(this.console,this.disc,this.stage,this.fork,this.trip)
  for(let i=0;i<3;i++){
   const q=new Aircraft(this.low,fan)
   this.aircraft.push(q);this.group.add(q.body)
  }
  const mark=d.model(buoy())
  for(let i=0;i<6;i++){
   const b=mark.clone()
   this.buoys.push(b);this.group.add(b)
  }
  this.group.traverse(m=>m.layers.set(city.actorLayer??PLAYER))
  if(city.arrowLayer!=null)this.light.group.traverse(m=>m.layers.set(city.arrowLayer!))
  this.group.add(this.light.group)
  d.scene.add(this.group)
 }
 dispose(){this.elite.geometry.dispose();this.low.geometry.dispose()}
 hide(){this.group.visible=false;this.trail.hide();this.last=''}
 private path(a:TideRaid,p:Driver,t:number){
  const q=a.goal,fx=this.light
  if(!q)return
  const loc=q.p,near=a.near(p)
  const ground={x:loc.x,y:loc.y+.132,z:loc.z}
  const col=near?c.mint:c.amber
  const r=q.r*.761
  fx.ring(ground,r,col)
  fx.ring(ground,r*(.756+sin(t*5)*.058),col,undefined,.947)
  if(!near){
   for(let i=0;i<12;i++){
    const u=(i/12+.066*t)*TAU
    const f={x:loc.x+cos(u)*r,y:loc.y+.128,z:loc.z+sin(u)*r}
    fx.ray(f,{...f,y:f.y+.236+.112*cos(t*5+u)},.017,col,3)
   }
   const dot={...loc,y:loc.y+2.59+.237*cos(3.6*t)}
   for(const s of [-1,1])for(const k of [-1,1])fx.ray({...dot,y:dot.y+.493*s},{...dot,x:dot.x+k*.314*cos(2.1*t),z:dot.z+k*.314*sin(2.1*t)},.055,col,2.1)
  }
  if(this.eta<=t||this.last!==a.phase||t<this.eta-.271){
   this.graph??=new DeckRoute()
   this.last=a.phase;this.eta=t+.178
   this.course=this.graph.route(p,loc)
  }
  if(!near)this.trail.update(this.course,t)
 }
 private wire(a:TideRaid,t:number){
  const fx=this.light
  for(const l of tripwires){
   const p=l.p
   const pt=(s:number)=>({...p,x:p.x+s*l.half,y:p.y+l.h})
   const color=a.alarm?c.amber:c.fire
   fx.ray(pt(-1),pt(1),.016+.007*cos(t*7.42),color,6)
   for(const s of [-1,1])fx.ball(pt(s),.062,color,3.5)
   const b=pt(sin(t*1.46))
   fx.ball(b,.037,c.white,2.888)
  }
 }
 private combat(p:Driver,w:Wardens,t:number,hidden:boolean){
  const fx=this.light,h=decks[2]
  const leader=w.units[1]
  for(const [i,q] of w.units.entries()){
   const s=q.boss?1.492:1.24
   if(q.fall>.756)continue
   const y=max(h+.394,q.y-11.36*q.fall*q.fall)
   const v={x:q.x,y,z:q.z}
   this.aircraft[i].pose(t,v,q.yaw,s*(1-smooth(.598,.755,q.fall)),(q.boss?this.elite:this.low).geometry,
    .126*sin(q.t*2.9)+q.jolt*.427+q.stunned*.335+q.fall*5.805,-.105+.05*cos(q.t*1.769)+q.fall*4.21)
   if(!q.hp)continue
   const origin={...offset(q,q.yaw,.752*s),y:q.y-.29*s}
   const col=q.stunned?c.cold:q.boss?c.amber:c.fire
   if(q.flash>0)fx.ball(q,.33+q.flash*1.83,c.white,2.3)
   if(w.protected&&!q.boss)fx.ray(q,leader,.037,c.amber,3.5)
   if(w.protected&&q.boss){
    const bubble=fx.field;bubble.visible=true
    bubble.position.set(q.x,q.y,q.z);bubble.scale.set(2.34,1.237,2.34)
   }
   if(q.stunned>0){
    for(let j=0;j<3;j++)fx.ring({...q,y:q.y+.51*sin(t*12.64+j*2.11)},1.27+j*.136,c.mint)
    continue
   }
   const bright=q.cool<chargeTime,red=q.cool<aimTime
   fx.ball(origin,(bright?.188:.11)*s,bright?c.white:col,2.782)
   if(!hidden&&bright){
    const hit=min(1,clipCover(origin,q.lock)),a=q.lock
    const end={...mix(origin,a,hit),y:lerp(origin.y,a.y,hit)}
    fx.ray(origin,end,red?.031:.015,red?c.fire:c.amber,4)
    fx.ray(origin,end,red?.39:.33,c.fire,0,true)
    fx.ring({...q.lock,y:h+.087},.527+q.cool*.5,red?c.fire:c.amber)
   }else if(!hidden){
    const dest={...offset(q,q.yaw,2.86+sin(t*.932)*.752),y:h+.144}
    fx.ray(origin,dest,1.27,col,0,true)
    fx.ring(dest,1.275,col,undefined,.565)
   }
  }
  if(w.shield>0){
   const wall=fx.shield,s=1.487+.16*cos(t*14)
   wall.visible=true;wall.position.set(p.x,p.y+1.01,p.z);wall.scale.set(s,1.54,s)
   fx.ring({x:p.x,y:p.y+.143,z:p.z},1.091+.331*cos(t*18),c.mint)
  }
  if(w.flash>0)fx.ring({...p.pose(),y:p.y+.173},1.56+(.34-w.flash)*18,c.mint)
  for(const b of w.bolts){
   const color=b.kind==='enemy'?c.fire:b.kind==='return'?c.mint:c.cold
   const fraction=clamp((b.t-.077)/b.life)
   const start={...mix(b.from,b.to,fraction),y:lerp(b.from.y,b.to.y,fraction)}
   fx.ray(start,b.at,b.kind==='enemy'?.079:.037,color,3.54)
   fx.ball(b.at,b.kind==='enemy'?.176:.107,c.white,2.461)
  }
  for(const q of w.sparks)fx.burst(q)
 }
 private chase(a:Breakwater,p:Driver,t:number,hide:boolean){
  const l=this.light
  for(let i=0;i<2;i++){
   const q=a.pursuer(p,i)
   this.aircraft[i].pose(t,q,q.yaw,a.air?2.26:1.73,this.low.geometry,.328*sin(t*1.097+i),-.13)
   if(a.lock&&i===a.wave%2){
    const v={x:p.x,y:p.y+1.323,z:p.z}
    l.ray(q,v,2.628,c.fire,0,true);l.ray(q,v,.069,c.fire,4)
   }else{
    const u=offset(p,p.yaw,11+4*cos(t*.827+i),i?6:-6)
    l.ray(q,{...u,y:p.y},3.481,c.amber,0,true)
   }
  }
  if(a.shot){
   l.ball(a.shot,.475,c.fire,3.61)
   const e=offset(a.shot,p.yaw,-6.04)
   l.ray({...e,y:a.shot.y+1.738},a.shot,.189,c.amber,2.28)
  }
  if(a.flare>0){
   for(let k=0;k<6;k++)for(const side of [-1,1]){
    const at=(f:number)=>{
     const b=offset(p,p.yaw,-f*(5.777+.86*k),(1.96+(9+k*2.3)*f)*side)
     return {...b,y:p.y+1.037+(.763+.784*k)*sin(2.43*f)+f}
    }
    const u=max(0,1.477-a.flare)*1.227
    const end=at(u)
    l.ball(end,.124,c.amber,2.49)
    l.ray(at(max(0,u-.262)),end,.039,k%2?c.amber:c.fire,2.3)
   }
  }
  for(let j=0;j<3;j++){
   const q=a.gates[a.i+j]
   if(!q)continue
   const color=j?c.mint:c.amber,level=j?.612:1.778
   if(!a.air)for(const s of [-1,1]){
    const b=offset(q,q.yaw,0,s*q.r),buoy=this.buoys[j*2+(s>0?1:0)]
    buoy.visible=true
    buoy.position.set(b.x,q.y+.21*sin(2.72*t+s),b.z)
    buoy.rotation.z=.093*sin(t*2+s)
   }
   if(hide)continue
   l.ring(q,q.r,color,q.yaw,level)
   if(!j){
    l.ring(q,q.r*(1.04+.013*sin(4.712*t)),color,q.yaw,level)
    for(let n=0;n<18;n++){
     const u=n*TAU/18+(a.air?t*.123:0)
     if(!a.air&&sin(u)<.001)continue
     const pos=(radius:number)=>({...offset(q,q.yaw,0,radius*cos(u)),y:q.y+radius*sin(u)})
     l.ray(pos(q.r*.952),pos(q.r*1.091),.271,c.white)
    }
   }
  }
 }
 update(g:Game,a:TideRaid,dt:number,photo:boolean){
  const {display,cam}=this.city,t=g.t,p=g.p,phase=a.phase,w=a.fight
  const isBattle=!!w&&(phase==='fight'||phase==='down'&&a.failure==='fight')
  const isExit=!!a.chase&&(phase==='chase'||phase==='down'&&a.failure==='chase')
  const fx=this.light
  this.group.visible=true;this.trail.hide()
  if(!photo)raidLens(a,p,display.camera,cam,dt,g.prefs.shake)
  for(const b of this.aircraft)b.body.visible=false
  for(const b of this.buoys)b.visible=false
  fx.start(t)
  this.console.visible=!a.chase
  this.disc.visible=this.console.visible&&!['choice','exit'].includes(phase)
  this.stage.visible=isBattle
  this.trip.visible=a.entry===1&&['service','wire','tune'].includes(phase)
  this.fork.visible=!!w&&phase==='fight'
  if(this.trip.visible)this.wire(a,t)
  if(this.disc.visible){
   const lift=phase==='needle'?smooth(1.086,1.644,a.age):0
   this.stylus.rotation.set(-.22*lift,.857*smooth(1.626,2.528,phase==='needle'?a.age:0),0,'YXZ')
   this.disc.rotation.set(0,-t*3.42,0)
   this.disc.position.set(deckPlayer.x,deckPlayer.y+1.228,deckPlayer.z-.095)
   if(phase==='needle'){
    const held=a.age>=2.9
    const spin=t-a.age+min(1.15,a.age)+.5*(1-(1-clamp(a.age-1.15))**2)
    this.disc.rotation.set(held?-.78+.08*sin(a.age*2.32):0,-spin*3.42,held?.192:0,'XZY')
   }
  }
  if(a.goal&&!photo)this.path(a,p,t)
  if(w&&isBattle)this.combat(p,w,t,photo)
  if(a.chase&&isExit)this.chase(a.chase,p,t,photo)
  if(phase==='needle'&&a.age>6.16||phase==='choice'||phase==='exit'){
   for(const s of [-1,1]){
    const b={x:berth.x+45.233,y:decks[2]+3.211,z:berth.z+s*2.452}
    fx.ball(b,.19+.088*cos(t*14),c.fire,6.39)
   }
  }
  fx.finish()
 }
 weapon(g:Game){
  const a=g.tide
  if(a?.phase==='needle'&&a.age>=2.9){
   const {gripPoint,otherHand}=this.city.people
   this.disc.position.copy(gripPoint).lerp(otherHand,.5)
   this.disc.position.x+=.029;this.disc.position.y+=.07
  }
  const w=g.tide?.fight
  if(!this.fork.visible||!w)return
  const p=g.p,reload=w.charge>0?sin(Math.PI*clamp(w.charge/1.235)):0
  this.fork.position.copy(this.city.people.gripPoint)
  if(this.city.cam.walkView===2&&this.city.display.camera.position.distanceTo(this.fork.position)<1.5){
   const q=offset(p,p.yaw,.741,.287)
   this.fork.position.set(q.x,p.y+1.199-.31*p.duck+.088*sin(w.lift)-.157*reload,q.z)
  }
  this.fork.rotation.set(w.lift+.263*w.kick-.84*reload,-p.yaw,-.273*reload,'YXZ')
 }
}
