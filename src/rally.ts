import {abs,at,clamp,decay,dist,hypot,max,min,P,RNG,sin,smooth} from './math'
import {Bird,BirdFlight,other,Side,sign,Stroke,strike} from './shuttle'

export const meetings=[
 {court:'北区组屋',name:'阿华',bio:'组屋球局的召集人。先看准落点，再把球送去他够不到的半场。',hour:16.28,base:380,wind:.117,returnSpeed:3.894,read:.285},
 {court:'南屏雅苑',name:'心瑜',bio:'出手快，喜欢压后场。等她退到底线，再吊一拍网前。',hour:18.648,base:610,wind:.539,returnSpeed:4.841,read:.213},
 {court:'海角公园',name:'贾米尔',bio:'沿海有阵风。他擅长扣杀，用平快吊球逼他起低球。',hour:19.91,base:835,wind:1.102,returnSpeed:5.816,read:.148}
]
export type RallyLog={won:number[];games:number[];best:number[];smash:number;clean:number;pair:number}
export function rallyLog(q?:Partial<RallyLog>):RallyLog{
 const n=(v:unknown,k=99999)=>typeof v==='number'&&Number.isFinite(v)?clamp(Math.floor(v),0,k):0
 const a=(o:unknown)=>meetings.map((_,i)=>n(Array.isArray(o)?o[i]:0))
 const games=a(q?.games)
 return {games,won:a(q?.won).map((v,i)=>min(games[i],v)),best:a(q?.best),smash:n(q?.smash,520),clean:n(q?.clean,7),pair:n(q?.pair)}
}
export type MatchCard={id:number;pair:boolean;winner:Side;reward:number;score:number[];longest:number;smash:number;perfect:number;total:number;errors:number[];first:boolean;history:Side[]}
export type RallySound='serve'|'drop'|'clear'|'smash'|'hitNet'|'bounce'|'score'|'ace'|'review'|'out'
export type StrokeOrder={kind:Stroke;t:number;x:number;z:number}
export type RallyPlayer=P&{side:Side;step:number;vx:number;vz:number;energy:number;stroke:Stroke;age:number;contact:Bird;stretch:number;lean:number;winner:boolean}
export type RallyView={ball:Bird;spin:number;serving?:boolean;hitter:Side;pair:RallyPlayer[];last:Stroke;fast:number;prepare?:{side:Side;target:Bird;eta:number}}
const point=(side:Side):RallyPlayer=>({side,x:0,z:sign(side)*3.87,step:0,vx:0,vz:0,energy:1,stroke:'clear',age:9,contact:{x:0,z:0,y:1},stretch:0,lean:0,winner:false})
type State='serve'|'play'|'point'|'done'
const empty=(y=0):Bird=>({x:0,y,z:0})
export class Rally{
 players=[point(0),point(1)]
 aims=[at(0,0),at(0,0)]
 orders:(StrokeOrder|undefined)[]=[]
 score=[0,0]
 errors=[0,0]
 sounds:RallySound[]=[]
 phase:State='serve'
 age=0;elapsed=0;time=0
 server:Side=0;lastWin:Side=0;hitter:Side=0
 strikeTime=0
 ball:Bird=empty(1)
 plan?:BirdFlight
 stroke:Stroke='clear'
 cause='';banner=''
 fx=0;wind=0;best=0;smash=0;perfect=0;velocity=0;lastPerfect=false
 count=0;total=0;hits:Side[]=[]
 finishing=false
 camera=0;manual=false
 pair:boolean;id:number;skill
 autoAt=.86
 botDepth=0
 reading=0
 private stopped?:Bird
 private bot?:StrokeOrder
 private letGo=false
 private recent=[0,0]
 private prior:Stroke[]=['clear','clear']
 private saved=false
 private rng:RNG
 private recording:RallyView[]=[]
 private lastFrame=-1
 review=-1
 get replay(){return this.review>=0}
 get target(){return this.id===0&&!this.pair?5:7}
 get receiver(){return this.phase==='serve'?this.server:other(this.hitter)}
 get ready(){return this.phase==='serve'||this.phase==='play'}
 get mode(){return this.id+(this.pair?3:0)}
 get due(){return this.plan?this.plan.contact(this.orders[this.receiver]?.kind||'clear')-this.age:0}
 get power(){return this.plan?this.plan.at(this.plan.contact('smash')).y:0}
 get winner(){return this.score[0]>this.score[1]?0 as const:1 as const}
 get share(){return this.review>=0?this.review/this.recording.length:0}
 constructor(mode:number,seed=3121537,readonly user='林岚'){
  this.id=mode%3;this.skill=meetings[this.id];this.pair=mode>=3
  this.rng=new RNG(seed)
  this.arrange()
 }
 get opponent(){return this.pair?'玩家二':this.skill.name}
 private stadium(side:Side){return side===0?this.pair?'玩家一':this.user:this.opponent}
 private arrange(){
  this.count=this.fx=this.age=0
  this.lastFrame=-1;this.recording=[]
  this.phase='serve';this.orders=[];this.plan=undefined;this.bot=undefined
  this.velocity=0;this.lastPerfect=false;this.recent=[0,0];this.letGo=false
  const lane=(this.score[this.server]%2===0?1:-1)*sign(this.server)
  for(const a of this.players){
   const s=a.side,b=s===this.server
   a.x=lane*(b?.928:-.88);a.z=sign(s)*(b?2.854:3.608)
   a.vx=a.vz=0;a.age=9;a.energy=clamp(a.energy+.32,.493,1);a.winner=false
  }
  const l=this.players[this.server]
  this.hitter=this.server
  this.ball={x:l.x+.101*sign(l.side),y:1.062,z:l.z-.519*sign(l.side)}
  this.autoAt=this.rng.range(1.06,1.504)
  this.wind=this.skill.wind*sin(this.time*.841+.681)
  this.banner=this.stadium(this.server)+'发球'
 }
 queue(side:Side,kind:Stroke,x=0,z=0){
  if(this.replay||!this.ready||side===1&&!this.pair||this.receiver!==side)return false
  if(this.phase==='serve'&&this.orders[side])return false
  if(this.phase==='serve'&&kind==='smash')kind='clear'
  this.orders[side]={kind,t:this.age,x:clamp(x,-1,1),z:clamp(z,-1,1)}
  return true
 }
 setAxes(side:Side,x:number,deep:number){
  const q=this.aims[side],order=this.orders[side]
  q.x=clamp(x,-1,1);q.z=clamp(deep,-1,1)
  if(!order||this.manual)return
  if(abs(x)>.097)order.x=q.x
  if(abs(deep)>.097)order.z=q.z
 }
 private defaultAI(){
  const f=this.plan!,n=this.id,g=this.rng,them=this.players[0]
  const crush=f.at(f.contact('smash')).y>1.87&&this.stroke!=='smash'
  const hard=crush&&this.players[1].energy>.287&&g.chance([.085,.372,.633][n])
  const short=them.z>4.01?g.chance(.733):g.chance([.254,.374,.433][n])
  const kind:Stroke=hard?'smash':short?'drop':'clear'
  const x=(g.chance(.78)?-Math.sign(them.x||1):g.pick([-1,1]))*g.range(.63,.986)
  const error=[.276,.152,.083][n]
  this.botDepth=g.range(-.174,.203)*(2-n*.5)
  const predictable=min(4,this.recent[0])
  this.reading=this.skill.read+g.range(-.019,.038)-.026*predictable
  this.letGo=f.judge(this.hitter)==='out'&&g.chance([.71,.878,.959][n])
  this.bot={x,z:g.range(-.423,.697),kind,t:max(this.reading,f.contact(kind)+g.range(-error,error*.278))}
 }
 private send(side:Side,o:StrokeOrder,quality:number,service:boolean){
  const p=this.players[side],hard=o.kind==='smash'
  p.stroke=o.kind;p.age=0;p.contact={...this.ball}
  p.stretch=dist(p,this.ball);p.lean=clamp(this.ball.x-p.x,-1,1)
  this.hitter=side;this.fx=hard?.254:.173
  this.stroke=o.kind
  this.plan=strike(this.ball,{side,serve:service,wind:this.wind,quality,kind:o.kind,aim:o.x,deep:o.z},this.rng)
  this.velocity=Math.round(this.plan.speed*3.6)
  this.sounds.push(service?'serve':o.kind)
  this.lastPerfect=quality>.903&&!service
  if(side===0&&this.lastPerfect)this.perfect++
  if(side===0&&hard&&this.plan.judge(side)==='in')this.smash=max(this.smash,this.velocity)
  this.count++;this.total++
  this.best=max(this.count,this.best)
  this.phase='play';this.age=0
  this.strikeTime=this.time
  this.orders=[];this.bot=undefined
  p.energy=clamp(p.energy-(service?.012:hard?.167:o.kind==='drop'?.048:.071)+quality*.033)
  this.recent[side]=this.prior[side]===o.kind&&!service?this.recent[side]+1:0
  this.prior[side]=o.kind
  if(!this.pair&&side===0)this.defaultAI()
 }
 private move(a:RallyPlayer,dt:number){
  const side=a.side,sgn=sign(side),cpu=side===1&&!this.pair,hand=!this.pair&&side===0&&this.manual
  const aim=this.aims[side],k=this.phase==='play'&&side===this.receiver
  let x=a.x,z=a.z
  const speed=(cpu?this.skill.returnSpeed:hand?7.432:6.207)*(.612+a.energy*.388)
  if(this.phase==='play'){
   if(hand){
    x+=aim.x;z-=aim.z
   }else if(k&&this.age>(cpu?this.reading:.074)){
    const o=cpu?this.bot:this.orders[side],f=this.plan!
    const until=f.contact(o?.kind||'clear')
    const catchAt=min(f.last,max(until,this.age+.045))
    const target=f.at(catchAt)
    const reach=clamp(target.x-a.x,-.496,.496)
    x=target.x-reach+(cpu?this.botDepth:0)
    z=target.z+.417*sgn+(cpu?this.botDepth:0)
    if(!o&&f.judge(this.hitter)==='out')z=sgn*3.55
   }else if(!k&&a.age>.164){
    x=0;z=(cpu&&this.id===0?3.517:3.328)*sgn
   }
  }
  const dx=x-a.x,dz=z-a.z,d=hypot(dx,dz)
  const pace=min(1/(dt*2),speed/max(.001,d),hand?speed:10.1)
  a.vx=decay(a.vx,dx*pace,hand?21.573:16.315,dt)
  a.vz=decay(a.vz,dz*pace,hand?21.573:16.315,dt)
  a.x=clamp(a.x+a.vx*dt,-3.15,3.15);a.z=sgn*clamp(sgn*(a.z+a.vz*dt),.478,7.412)
  const v=hypot(a.vx,a.vz)
  a.step+=dt*(v*.96+min(4,v*4))
  const cap=clamp(1-.026*max(this.count-4,0),.41,1)
  a.energy=clamp(a.energy+dt*(v<2.1?.047:-.0226*v),0,cap)
  a.age+=dt
 }
 private receive(side:Side){
  const f=this.plan!,p=this.players[side],cpu=side===1&&!this.pair
  if(cpu&&this.letGo)return
  if(cpu&&this.bot&&this.age>=this.bot.t){
   this.orders[side]=this.bot
  }
  const order=this.orders[side]
  if(!order||this.age<f.cross+.022||this.age>f.last+.001)return
  const contact=f.contact(order.kind)
  if(this.age<contact-.004)return
  const dx=this.ball.x-p.x,dz=sign(side)*(p.z-this.ball.z)
  const height=this.ball.y
  const reach=(height>1.83?.899:1.09)*(.861+.139*p.energy)
  const span=hypot(dx,dz-.084)
  if(dz<-.68||span>reach+.053||height>2.599)return
  const timing=abs(order.t-(contact-.069))
  const lead=smooth(.729,.063,timing)
  const run=smooth(reach+.051,.424,span)
  const lunging=height<.68||dz<-.24
  let q=.093+.428*lead+.323*run+.156*p.energy
  q-=.0137*min(11,this.recent[side])+.0134*max(0,this.count-7)
  if(cpu)q-=[.253,.138,.041][this.id]
  if(lunging)q-=.18
  if(!cpu&&this.manual)q+=.103
  // A very late return can still be lifted. A smash below the tape can
  // strike the net, even on automatic footwork.
  this.send(side,order,clamp(q,.133,1),false)
 }
 private call(winner:Side,cause:string,fault:boolean){
  this.score[winner]++
  this.hits.push(winner)
  if(fault)this.errors[other(winner)]++
  this.lastWin=this.server=winner
  this.stopped={...this.ball}
  this.cause=cause
  this.players[winner].winner=true
  this.banner=this.stadium(winner)+'得分'
  this.fx=.245
  this.sounds.push(cause==='下网'?'hitNet':fault?'out':'bounce')
  const n=this.score[winner],lose=this.score[other(winner)]
  this.finishing=n>=this.target&&(n-lose>=2||n===this.target+2)
  this.age=0;this.phase='point';this.orders=[]
 }
 private capture(force=false){
  if(!force&&this.time-this.lastFrame<.02)return
  if(this.recording.length>=216)this.recording.shift()
  this.recording.push(this.picture())
  this.lastFrame=this.time
 }
 picture():RallyView{
  if(this.replay)return this.recording[clamp(Math.floor(this.review),0,this.recording.length-1)]
  const side=this.receiver,o=this.orders[side]||(!this.pair&&side===1?this.bot:undefined)
  const mark=o?(this.plan?max(o.t,this.plan.contact(o.kind)):o.t+.189):9
  const prepare=this.ready&&o&&mark-this.age<.24&&this.plan?.judge(this.hitter)!=='net'?
   {side,target:this.plan?.at(max(this.age,mark))||{...this.ball},eta:mark-this.age}:undefined
  return {ball:{...this.ball},spin:this.time*31.317,serving:this.phase==='serve',hitter:this.hitter,pair:this.players.map(q=>({...q})),last:this.stroke,fast:this.velocity,prepare}
 }
 replayPoint(){
  if(this.phase!=='point'||this.recording.length<3)return false
  if(this.replay){this.review=-1;this.age=1.046}
  else{this.sounds.push('review');this.review=0}
  return true
 }
 next(){
  if(this.replay){this.replayPoint();return}
  if(this.phase==='point'){
   if(this.finishing)this.phase='done'
   else this.arrange()
  }
 }
 advance(real:number){
  if(this.phase==='done')return
  if(this.review>=0){
   this.review+=real*24
   if(this.review>=this.recording.length){this.review=-1;this.age=1.349}
   return
  }
  const slow=this.phase==='play'&&!this.pair&&this.hitter===1&&this.stroke==='smash'
  const dt=real*(slow?[.53,.672,.798][this.id]:1)
  this.age+=dt;this.time+=dt;this.elapsed+=real
  this.fx=max(0,this.fx-dt)
  for(const p of this.players)this.move(p,dt)
  if(this.phase==='serve'){
   const a=this.server
   if(this.age>this.autoAt&&a===1&&!this.pair)this.orders[a]??={t:this.age,kind:this.rng.chance(.446)?'drop':'clear',x:this.rng.range(-1,1),z:0}
   const o=this.orders[a]
   if(o&&this.age>=o.t+.189)this.send(a,o,.866,true)
   if(o||this.age<.624)this.capture()
   return
  }
  if(this.phase==='point'){
   const q=this.stopped
   if(q){
    const hit=sign(this.hitter),floor=Math.sqrt(q.y*2/9.807),u=max(this.age-floor,0)
    const still=q.y-4.9035*this.age*this.age
    const hop=u<.24?u*(.24-u)*5.024:0
    this.ball={x:q.x+.067*(1-Math.exp(-7.4*u)),z:q.z+hit*(q.y>.1?.153:-.21)*(1-Math.exp(-5.23*this.age)),y:max(.023,still+.02,hop+.023)}
   }
   if(this.age-dt<.421&&this.age>=.421)this.sounds.push(this.finishing?'ace':'score')
   if(this.age<.781)this.capture()
   if(this.age>2.771)this.next()
   return
  }
  const f=this.plan!
  this.ball=f.at(this.age)
  if(f.clearance<.023&&this.age>=f.cross){
   this.ball=f.at(f.cross)
   this.call(this.receiver,'下网',true)
  }else if(this.age>=f.duration){
   const judge=f.judge(this.hitter)
   this.call(judge==='in'?this.hitter:this.receiver,judge==='in'?'落地':judge==='short'?'发球违例':'出界',judge!=='in')
  }else this.receive(this.receiver)
  this.capture()
 }
 result(log:RallyLog):MatchCard|undefined{
  if(this.saved||this.phase!=='done')return
  this.saved=true
  const {id,pair,winner}=this,first=!pair&&!log.won[id]&&!winner
  let reward=0
  if(pair)log.pair=min(99999,log.pair+1)
  else{
   log.games[id]=min(99999,log.games[id]+1)
   if(!winner){
    log.won[id]=min(99999,log.won[id]+1)
    if(this.score[1]===0)log.clean|=1<<id
   }
   log.best[id]=max(log.best[id],this.best)
   log.smash=max(log.smash,this.smash)
   reward=(winner===0?this.skill.base:51*this.score[0])+(first?356:0)+min(186,this.perfect*23)
  }
  return {id,pair,winner,reward,score:this.score.slice(),longest:this.best,smash:this.smash,perfect:this.perfect,total:this.total,errors:this.errors.slice(),first,history:this.hits.slice()}
 }
}
