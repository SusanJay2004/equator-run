import {TAU,hypot,cos,sin,abs,clamp,max,min,mod} from './math'

export const width=600,depth=1000,centre=269,radius=13.45
export const atRest=872,shooter=549,step=1/360
export const hingeY=858,hinge=120,blade=94,bat=11.221
export const sides=[-1,1]
export const buttons=()=>({left:false,right:false,pull:false,bump:false})
export type PinKeys=ReturnType<typeof buttons>
export type PinCue='shoot'|'roll'|'pop'|'flip'|'slip'|'lock'|'extra'|'kick'|'save'|'out'|'bell'|'tilt'|'finish'
export type Wall={x:number,y:number,x2:number,y2:number,r:number,kind:'rim'|'rail'|'sling'|'target'|'gate'|'wire',id:number}
export const rails:Wall[]=[]
function line(x:number,y:number,x2:number,y2:number,r=5,kind:Wall['kind']='rail',id=0){
 rails.push({x,y,x2,y2,r,kind,id})
}
function turn(x:number,y:number,r:number,start:number,end:number,slices:number){
 for(let j=0;j<slices;j++){
  const a=start+(end-start)*j/slices,b=start+(end-start)*(j+1)/slices
  line(x+r*cos(a),y+r*sin(a),x+r*cos(b),y+r*sin(b),5,'rim')
 }
}
const pi=Math.PI
// Outside rail and a one-way wire at the head of the plunger lane.
turn(186,193,167,pi,pi*1.5,15)
line(186,26,413,26,5,'rim')
turn(413,193,167,-pi*.5,0,15)
line(580,193,580,961,5,'rim')
line(580,961,519,961,5,'rim')
line(519,202,519,961,5,'rim')
line(519,202,580,177,3.7,'gate')
line(19,193,19,754,5,'rim')
for(const s of sides){
 const x=(u:number)=>centre+s*u
 line(x(250),754,x(hinge),hingeY,6,'rim')
 // Inlanes. Shots off the orange side of the triangular kicker earn a small kick.
 line(x(173),645,x(96),764,5.6,'sling',s<0?0:1)
 line(x(96),764,x(174),718)
 line(x(174),718,x(173),645)
 line(x(199),544,x(178),485,5)
 line(x(178),485,x(178),467,6)
 line(x(178),467,x(199),416,6)
 line(x(205),371,x(205),310,5,'target',s<0?0:2)
 line(x(205),591,x(205),553,5,'target',s<0?1:3)
 // Two curved wire guides return the ball from the upper loops.
 line(x(132),328,x(154),252,4,'wire')
 line(x(154),252,x(149),189,4,'wire')
 line(x(149),189,x(123),148,4,'wire')
 line(x(35),133,x(35),189,4.8,'wire')
}
export const bumpers=[
 {x:203,y:274,r:31,points:170},{x:335,y:274,r:31,points:170},{x:269,y:373,r:35,points:270},
 {x:159,y:527,r:27,points:190},{x:379,y:527,r:27,points:190}
]
export const rollover=[{x:197,y:161},{x:269,y:161},{x:341,y:161}]
export const scoop={x:centre,y:586,r:22}
export const tuners=[{x:centre-202,y:222},{x:centre+202,y:222}]
export type Orb={id:number,x:number,y:number,vx:number,vy:number,lock:number,last:number,roll:number,safe:number,stuck:number}
export function bladeTip(i:number,angle:number){
 const dir=i===0?-1:1,x=centre+dir*hinge
 return {x,y:hingeY,x2:x-dir*blade*cos(angle),y2:hingeY+blade*sin(angle),r:bat}
}
export type PinRecord={best:number,balls:number,jackpots:number,clears:number}
export function readPins(value?:unknown):PinRecord{
 const a=value&&typeof value==='object'?value as Partial<PinRecord>:{}
 const read=(n=0)=>Number.isSafeInteger(n)&&n>=0&&n<1e9?n:0
 return {best:read(a.best),balls:read(a.balls),jackpots:read(a.jackpots),clears:read(a.clears)}
}
export const scoreString=(n:number)=>Math.floor(n).toLocaleString('en-US')
export const pinGoal=38000

// All coordinates are millimetres on a playfield pitched down towards the
// apron. Fixed substeps keep the fastest ball below one radius of travel.
type Edge={x:number,y:number,x2:number,y2:number,r:number}
export function deflect(a:Orb,w:Edge,restitution:number,omega=0,kick=0){
 const u=w.x2-w.x,v=w.y2-w.y,dx=a.x-w.x,dy=a.y-w.y
 const t=clamp((u*dx+v*dy)/(u*u+v*v||1))
 const sx=dx-t*u,sy=dy-t*v,r=radius+w.r
 const d=sx*sx+sy*sy
 if(d>=r*r)return 0
 const len=Math.sqrt(d),nx=len>1e-8?sx/len:0,ny=len>1e-8?sy/len:-1
 a.x+=nx*(r-len+.001);a.y+=ny*(r-len+.001)
 // Velocity of the actual point of contact, including a moving bat.
 const wx=-omega*(t*v+w.r*ny),wy=omega*(t*u+w.r*nx)
 const speed=(wx-a.vx)*nx+(wy-a.vy)*ny
 if(speed<=0)return 0
 const slide=(wx-a.vx)*ny-(wy-a.vy)*nx
 const bounce=(1+restitution)*speed+(speed>74?kick:0)
 const friction=clamp(slide*.064,-bounce*.114,bounce*.114)
 a.vx+=nx*bounce+ny*friction
 a.vy+=ny*bounce-nx*friction
 return speed
}
export function collideBalls(a:Orb,b:Orb){
 const dx=a.x-b.x,dy=a.y-b.y,rr=2*radius
 if(dx*dx+dy*dy>=rr*rr)return
 const d=hypot(dx,dy),x=d>1e-8?dx/d:1,y=d>1e-8?dy/d:0
 const fix=(rr-d+.01)*.5
 a.x+=x*fix;a.y+=y*fix;b.x-=x*fix;b.y-=y*fix
 const j=((b.vx-a.vx)*x+(b.vy-a.vy)*y)*.932
 if(j<=0)return
 a.vx+=x*j;a.vy+=y*j;b.vx-=x*j;b.vy-=y*j
}
const pocketEdges=bumpers.map(q=>({...q,x2:q.x,y2:q.y}))
export class PinTable{
 readonly orbs:Orb[]=[]
 // Clockwise flipper orientation. A positive angle tilts the tip down.
 bats=[.482,.482];omega=[0,0]
 flares=[0,0,0,0,0];spins=[0,0];spinRates=[0,0];sling=[0,0]
 targets=0;lights=0;level=1;jackpots=0;hitCount=0
 coil=1;power=[1,1];strokes=[-1,-1];perfect=0;focus=0;goodHit=[-2,-2]
 clock=0;elapsed=0;score=0;ball=1;launches=0
 multiball=0;lock=0;save=0
 view=0;paid=false
 charged=0;ready=true;over=false;pause=false;tilt=0;warning=0;nudge=0
 shake=0;last=0;combo=0;bestCombo=0;safeUsed=false
 message='拉开发射杆';labelTime=0
 cues:PinCue[]=[]
 private left=0
 private prior=buttons()
 private serial=0
 constructor(){this.load()}
 get phase(){return this.over?'finish':this.pause?'pause':this.tilt>0?'tilt':this.ready?'ready':this.multiball>0?'multi':'play'}
 get spring(){return .76-.24*cos(min(1,this.charged/1.014)*Math.PI)}
 get charge(){return this.charged>0?(this.spring-.52)/.48:0}
 get active(){return this.orbs[0]}
 private load(){
  this.ready=true;this.charged=0
  this.orbs.push(this.make(shooter,atRest,0,0))
 }
 private make(x:number,y:number,vx:number,vy:number):Orb{
  return {id:this.serial++,x,y,vx,vy,lock:0,last:-1,roll:0,safe:0,stuck:0}
 }
 private sound(c:PinCue){
  if(!this.cues.includes(c)&&this.cues.length<15)this.cues.push(c)
 }
 private flash(msg:string,time=1.22){
  this.message=msg;this.labelTime=time
 }
 shoot(){
  if(this.over||!this.ready||this.pause||!this.orbs[0])return
  const a=this.orbs[0]
  this.ready=false;this.launches++
  this.save=this.safeUsed?0:6.2
  a.vy=-(1402+this.spring*1193)
  a.y=atRest-2;this.charged=0
  this.sound('shoot')
  this.flash(this.ball===3?'最后一球':'第 '+this.ball+' 球　·　点亮上方三盏灯')
 }
 private award(points:number,msg:string){
  if(this.tilt>0)return
  this.combo=this.clock-this.last<1.882?min(12,this.combo+1):1
  this.hitCount++;this.bestCombo=max(this.combo,this.bestCombo)
  this.last=this.clock
  const value=(points+10*(this.combo-1))*this.level*(this.focus>0?2:1)
  this.score+=value
  if(this.multiball<=0&&this.lock<=0)this.flash(msg+'　+'+scoreString(value),.657)
 }
 private boost(a:Orb){
  this.jackpots++;this.level=min(5,this.level+1)
  this.score+=2300*this.level
  this.multiball=20;this.lock=0;this.lights=this.targets=0
  this.sound('extra');this.flash('金阶多球　·　'+this.level+' 倍',2.46)
  a.x=scoop.x;a.y=scoop.y;a.vx=-527;a.vy=-1433;a.lock=0
  if(this.orbs.length<3)this.orbs.push(this.make(centre+45,scoop.y,534,-1586))
  if(this.orbs.length<3)this.orbs.push(this.make(centre-48,scoop.y,-746,-1293))
 }
 private lamps(a:Orb){
  if(this.tilt>0||this.multiball>0||this.orbs.length>1)return
  // A switch closes on entry and stays lit. The capture magnet takes over
  // only after a complete row, then releases all three balls together.
  for(let j=0;j<3;j++){
   const q=rollover[j]
   if(!(this.lights>>j&1)&&(q.x-a.x)**2+(q.y-a.y)**2<22.5**2){
    this.lights|=1<<j;this.award(150,'钟灯');this.sound('bell')
   }
  }
  if(!this.lock&&(this.lights===7||this.targets===15)){
   this.lock=18;this.flash('钟门已开　·　把球打进金环',2.147);this.sound('bell')
  }
  if(this.lock>0){
   const dx=scoop.x-a.x,dy=scoop.y-a.y,d=dx*dx+dy*dy
   if(d<88**2){
    const pull=75*step*(1-d/88**2)
    a.vx+=dx*pull;a.vy+=dy*pull
    if(d<30**2){
     a.x=scoop.x;a.y=scoop.y;a.vx=a.vy=0
     a.lock=.573;this.sound('lock');this.flash('金环捕获',.607)
    }
   }
  }
 }
 private contacts(a:Orb,bat:Edge[]){
  for(const w of rails){
   if(a.x<min(w.x,w.x2)-21||a.x>max(w.x,w.x2)+21||a.y<min(w.y,w.y2)-21||a.y>max(w.y,w.y2)+21)continue
   if(w.kind==='gate'&&(a.vy<0||a.y>199))continue
   const side=w.kind==='sling'&&!this.tilt&&!this.sling[w.id]
   const velocity=deflect(a,w,side?.892:w.kind==='wire'?.78:.692,0,side?749:0)
   if(velocity<88)continue
   if(w.kind==='target'&&!this.tilt){
    const fresh=!(this.targets>>w.id&1)
    this.targets|=1<<w.id
    if(fresh){this.award(210,'铜片');this.sound('bell')}
   }else if(side){
    this.sling[w.id]=.206;this.award(90,'弹射')
    this.sound('kick')
   }else if(velocity>407&&this.clock-a.last>.126){
    this.sound('roll');a.last=this.clock
   }
  }
  for(let i=0;i<pocketEdges.length;i++){
   const bumper=pocketEdges[i]
   if(abs(a.y-bumper.y)>52||abs(a.x-bumper.x)>52)continue
   const ready=!this.flares[i]&&!this.tilt
   const speed=deflect(a,bumper,.764,0,ready?817:0)
   if(speed>78&&ready){
    this.flares[i]=.142
    this.shake=max(this.shake,.286);this.award(bumper.points,'撞铃');this.sound('pop')
   }
  }
  if(a.y>737&&a.x<510)for(let i=0;i<2;i++){
   const impact=deflect(a,bat[i],.583,this.omega[i])
   if(impact>439)this.sound('roll')
   // Reward a single, well-timed return. A cradle, a brush on the hinge
   // or two simultaneous strokes still deflect normally, without a bonus.
   if(impact>588&&a.vy< -558&&abs(a.x-bat[i].x)>29&&this.omega[i]*sides[i]>1&&
      this.clock-this.strokes[1-i]>.145&&this.clock-this.goodHit[i]>.264&&this.bats[1-i]>.26){
    this.goodHit[i]=this.clock;this.focus=2.45;this.perfect++
    this.award(350,'精准击回');this.sound('bell')
   }
  }
  for(let i=0;i<2;i++){
   const h=tuners[i]
   if(abs(h.x-a.x)<28&&abs(h.y-a.y)<13&&a.safe<=0&&abs(a.vy)>180){
    a.safe=.251;this.spinRates[i]=a.vy>0?29:-29;this.award(130,'转门');this.sound('slip')
    a.vy*=.922
   }
  }
  this.lamps(a)
 }
 private drained(){
  if(this.orbs.length>0)return
  this.focus=0
  if(this.save>0&&!this.safeUsed){
   this.save=0;this.safeUsed=true;this.load();this.sound('save');this.flash('开球保护　·　再来一次',2.5)
   return
  }
  if(this.ball>=3){
   this.over=true;this.sound('finish');this.flash('今夜收台')
   return
  }
  this.ball++;this.safeUsed=false;this.level=1;this.combo=0;this.multiball=0
  this.tilt=this.warning=this.nudge=0
  this.load();this.sound('out');this.flash('准备第 '+this.ball+' 球',1.491)
 }
 private bump(){
  if(this.nudge>0||this.ready||this.tilt>0)return
  this.nudge=.531;this.warning+=1
  this.shake=1
  if(this.warning>2.506){
   this.tilt=2.75;this.warning=0;this.save=0
   this.sound('tilt');this.flash('摇台过度　·　挡板锁住',2.75)
   return
  }
  for(const a of this.orbs)if(!a.lock){
   a.vy-=337
   a.vx+=a.x<centre?-184:184
  }
  this.sound('kick')
 }
 private tick(k:PinKeys){
  this.clock+=step
  const cut=(n:number)=>max(0,n-step)
  this.tilt=cut(this.tilt);this.warning=max(0,this.warning-step*.282)
  this.nudge=cut(this.nudge);this.labelTime=cut(this.labelTime)
  this.shake*=.939
  if(this.lock>0&&!(this.lock=cut(this.lock))){
   this.lights=0;this.targets=0
  }
  const bats:Edge[]=[]
  // Shared coil supply. Holding a bat consumes no stroke energy, a full
  // double stroke recovers in just over half a second.
  this.coil=min(1,this.coil+step*1.58)
  let draw=0
  for(let i=0;i<2;i++){
   const pressed=(i?k.right:k.left)&&!this.tilt
   const base=this.bats[i]
   if(pressed&&base===.482){
    this.power[i]=.408+.592*this.coil
    draw+=.464;this.sound('flip');this.strokes[i]=this.clock
   }
   const next=pressed?max(-.482,base-step*19.246*this.power[i]):min(.482,base+step*11.114)
   this.bats[i]=next;this.omega[i]=(next-base)/step*(i===0?1:-1)
   bats.push(bladeTip(i,next))
   this.sling[i]=cut(this.sling[i])
   this.spins[i]=mod(this.spins[i]+step*this.spinRates[i],TAU)
   this.spinRates[i]*=.9943
  }
  this.coil=max(0,this.coil-draw)
  for(let i=0;i<this.flares.length;i++)this.flares[i]=cut(this.flares[i])
  if(this.ready){
   if(k.pull){
    this.charged+=step
    this.orbs[0].y=atRest+this.charge*54.81
   }else if(this.charged>0)this.shoot()
   return
  }
  this.focus=cut(this.focus);this.save=cut(this.save);this.elapsed+=step
  this.multiball=cut(this.multiball)
  if(k.bump&&!this.prior.bump)this.bump()
  if(this.orbs.length<2)this.multiball=0
  for(let j=this.orbs.length-1;j>=0;j--){
   const a=this.orbs[j]
   if(a.lock>0){
    if(!(a.lock=cut(a.lock)))this.boost(a)
    continue
   }
   a.safe=cut(a.safe)
   const v=hypot(a.vx,a.vy),drag=min(.99959,2791/max(1,v))
   a.vx*=drag;a.vy=a.vy*drag+step*1138
   a.x+=a.vx*step;a.y+=a.vy*step;a.roll+=v*step/radius
   this.contacts(a,bats)
   for(let i=0;i<j;i++)if(!a.lock&&!this.orbs[i].lock)collideBalls(a,this.orbs[i])
   if(a.y>975||a.x<0||a.x>600){
    this.orbs.splice(j,1);this.drained();continue
   }
   // Unstick a perfectly balanced resting ball. A cradled flipper is
   // intentional and stays under the player's control.
   a.stuck=v<17&&(a.y<731||!k.left&&!k.right)?a.stuck+step:0
   if(a.stuck>1.529||a.x>519&&a.y>872&&a.vy>0){
    if(a.x>519){
     a.x=shooter;a.y=atRest;a.vx=0;a.vy=-2357
    }else{
     a.vx+=a.x>centre?-392:392;a.vy-=681
    }
    this.sound('slip');a.stuck=0
   }
  }
 }
 update(dt:number,k:PinKeys){
  if(this.pause||this.over||!Number.isFinite(dt)||dt<=0)return
  this.left+=min(dt,.15)
  while(this.left>=step-1e-11&&!this.over){
   this.left-=step
   this.tick(k)
   this.prior.bump=k.bump
  }
 }
}
