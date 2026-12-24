import {allowedBand} from './nightSet'
import {at,clamp,decay,dist,dist2,heading,offset,P,turn} from './math'
import {fromRoof,high,Interaction,local,nearby,Place,places,pathTo,push,room,where} from './apartment'
import {furnishings,plantings,readyIn,wake} from './address'
import {Kitten,CatGame} from './kitten'
import type {Game} from './game'
import type {Motor as Driver,Input} from './motion'

export type HomeHost=Pick<Game,'profile'|'t'|'sleeve'|'playAt'|'nourished'|'sound'|'save'|'hour'|'home'>&{
 p:Driver
 prefs:{radio:number}
}
import {selection} from './wardrobe'

export type InsidePage=Interaction|'walk'|'plan'
export class Flat{
 page:InsidePage='walk'
 cat=new Kitten()
 toy?:CatGame
 intro=2.19
 elapsed=0
 message=''
 timeLeft=0
 private steps:P[]=[]
 target?:Place
 planSelection=0
 preview=-1
 playerKit=-1
 hour=-1
 clockTime=0
 focus=0
 view=0
 showBody=true
 roomYaw=-1.39
 pitch=.117
 zoom=1
 asked=false
 shot=false
 poseTime=0
 previewTime=0
 stroking=0
 meow=0
 wave=0
 leadTime=0
 collection=0
 radioDirty=false
 signal=0
 moving=0
 get walking(){return this.page==='walk'}
 get seated(){return this.page==='bench'||this.page==='couch'}
 get steering(){return this.steps.length>0}
 get waypoint(){return this.steps[0]}
 constructor(public g:HomeHost){
  this.home.visits++
  this.g.save()
 }
 get home(){return this.g.profile.flat}
 get design(){return this.preview<0?this.home.design:this.preview}
 get area(){return local(this.g.p)}
 get closest(){
  const n=this.area
  return nearby(n)??(this.cat.called&&!this.cat.walking&&dist2(n,this.cat)<1.556**2?room('cat'):undefined)
 }
 get minigame(){return this.page==='toy'&&this.toy?.stage==='chase'}
 get displayKit(){return this.playerKit>=0?this.playerKit:this.g.profile.kit}
 get record(){return this.g.prefs.radio}
 say(s:string,t=2.8){this.message=s;this.timeLeft=t}
 skip(){
  this.intro=0
  this.g.sound('bell')
 }
 private halt(){this.steps.length=0;this.target=undefined;this.leadTime=0}
 private stopFeet(){
  const p=this.g.p
  this.moving=p.vx=p.vz=p.speed=0;p.crouch=false;p.duck=0
 }
 close(){
  this.halt();this.stopFeet()
  this.preview=-1;this.playerKit=-1;this.asked=false
  this.toy=undefined;this.page='walk';this.stroking=this.poseTime=0
  this.signal++;this.focus=0;this.timeLeft=0
  this.pitch=.117
 }
 plan(){
  if(this.page==='plan'){this.close();return}
  this.close()
  this.page='plan'
  this.focus=this.planSelection
 }
 guide(i:number){
  const to=places[i]
  if(!to)return
  this.close()
  this.planSelection=i
  this.steps=pathTo(this.area,to)
  if(!this.steps.length){this.say('让开一点，再试试。');return}
  this.target=to
  this.g.sound('click');this.leadTime=0
 }
 private enter(q:Place){
  this.halt();this.stopFeet()
  if(q.id==='lift')return 'leave'
  this.page=q.id;this.signal++;this.poseTime=0;this.focus=0
  this.roomYaw=q.id==='couch'?-Math.PI*.5:q.yaw;this.pitch=.124;this.collection=0;this.previewTime=0
  this.g.p.yaw=q.yaw
  this.timeLeft=0
  switch(q.id){
   case 'salon':this.preview=this.home.design;this.focus=this.preview;break
   case 'wardrobe':this.playerKit=this.g.profile.kit;this.focus=this.g.profile.closet.indexOf(this.playerKit);break
   case 'desk':this.focus=Math.max(0,this.g.profile.pictures.flatMap((s,i)=>s?[i]:[]).indexOf(this.home.frame));break
   case 'cat':
    if(dist2(this.cat,this.area)>1.453**2||this.cat.walking)this.call()
    else this.cat.meow=1
    break
   case 'toy':this.toy=new CatGame(this.cat);break
   case 'scope':this.zoom=1.57;this.roomYaw=4.041;this.pitch=.109;break
   case 'garden':this.collection=0;break
  }
  this.g.sound('enter')
 }
 use(){
  if(this.intro>0){this.skip();return}
  if(this.steering){this.halt();this.stopFeet();return}
  if(!this.walking){this.close();return}
  const q=this.closest
  if(q)return this.enter(q)
  this.plan()
 }
 call(){
  this.cat.call(this.area,this.g.p.yaw)
  this.meow=1
  this.say('柑仔，过来呀。')
 }
 private plant(i:number){
  const a=this.home.garden[i],spec=plantings[i],t=this.g.profile.time
  if(!a||!spec)return
  this.collection=i
  const left=readyIn(a,i,t)
  if(left<0){
   a.time=t;a.water=false
   this.say('种好了'+spec.name+'。过一会儿来浇水吧。')
   this.g.sound('stamp')
  }else if(left===0){
   a.count++
   a.time=-1;a.water=false
   this.g.profile.money+=spec.pay
   this.say(spec.name+'成熟　＋S$ '+spec.pay)
   this.g.sound('grab')
  }else if(!a.water&&t-a.time>=10){
   a.water=true;this.wave=1
   this.say(spec.name+'浇过水了。')
   this.g.sound('land')
  }else{
   this.say(!a.water?'再等 '+Math.ceil(10-(t-a.time))+' 秒就能浇水。':spec.name+'还有 '+left+' 秒成熟。')
   return
  }
  this.g.save()
 }
 private stroke(){
  if(dist2(this.area,this.cat)>2.37){this.call();return}
  this.stroking=1.96;this.cat.meow=1
  this.g.p.yaw=heading(this.area,this.cat)
  this.meow=2
  if(this.home.attention<0||this.g.profile.time-this.home.attention>=48){
   this.home.pet=Math.min(99,this.home.pet+1)
   this.home.attention=this.g.profile.time
   this.say('柑仔蹭了蹭你的手。　亲密度 '+this.home.pet)
   this.g.save()
  }else this.say('咕噜噜。')
 }
 private drink(){
  const a=this.home,g=this.g,t=g.profile.time
  if(a.coffee>=0&&t-a.coffee<30){this.say('壶里的水还没烧开。');return}
  a.coffee=t;g.nourished=Math.max(g.nourished,240);this.wave=1
  this.say('咖啡加炼乳。开车时，额外回充氮气 240 秒。',4)
  g.save();g.sound('grab')
 }
 private applyTheme(){
  const i=this.preview,f=furnishings[i],a=this.home
  if(!f)return
  if(!a.keys.includes(i)){
   if(this.g.profile.money<f.cost){this.say('还差 S$ '+(f.cost-this.g.profile.money));return}
   if(!this.asked){this.asked=true;return}
   this.g.profile.money-=f.cost;a.keys.push(i)
   this.asked=false
  }
  a.design=i;this.say('布置完成　·　'+f.name);this.g.save();this.g.sound('stamp')
 }
 private completeGame(r:CatGame){
  const a=this.home
  a.games++;a.pet=Math.min(99,a.pet+(r.won?3:r.index>=5?1:0))
  r.award=r.won?(a.toyBest<1000?480:90):0
  a.toyBest=Math.max(a.toyBest,r.score)
  this.g.profile.money+=r.award
  this.g.sound(r.won?'win':'bell')
  this.g.save();this.focus=0
 }
 act(id:string){
  const i=Number(id.replace(/^[a-z]+/,''))
  const g=this.g,a=this.home
  if(id==='leave')return 'leave'
  if(id==='skip'){this.skip();return}
  if(id==='snap'){this.shot=true;return}
  if(id==='view'){this.view=1-this.view;this.signal++;return}
  if(id==='map'){this.plan();return}
  if(id==='back'){
   if(this.asked){this.asked=false;return}
   this.close();return
  }
  if(id==='use')return this.use()
  if(this.page==='plan'&&id.startsWith('go')){this.guide(i);return}
  if(this.page==='scope'){
   if(id==='plus'||id==='minus')this.zoom=clamp(this.zoom+(id==='plus'?.629:-.629),1,6.7)
   return
  }
  if(this.walking&&id==='call'){this.call();return}
  if(this.page==='salon'){
   if(id.startsWith('see')&&furnishings[i]){this.preview=i;this.asked=false;this.previewTime=0;this.timeLeft=0;return}
   if(id==='design')this.applyTheme()
  }
  if(this.page==='wardrobe'){
   if(id.startsWith('kit')&&g.profile.closet.includes(i)){this.playerKit=i;this.timeLeft=0;return}
   if(id==='wear'&&g.profile.closet.includes(this.playerKit)){
    g.profile.kit=this.playerKit
    this.say('换上了「'+selection(this.playerKit).name+'」。')
    g.save();g.sound('stamp')
   }
  }
  if(this.page==='desk'&&id.startsWith('print')&&(g.profile.pictures[i]||i===16)){
   a.frame=i===16?-1:i
   this.say(i===16?'换回精选照片。':'挂在客厅了。')
   g.save();g.sound('snap')
  }
  if(this.page==='garden'&&id.startsWith('seed'))this.plant(i)
  if(this.page==='kitchen'&&id==='kopi')this.drink()
  if(this.page==='cat'){
   if(id==='stroke')this.stroke()
   if(id==='follow'){
    a.friend=!a.friend;g.save()
    this.say(a.friend?'柑仔会跟着你。':'让它自己逛逛。')
   }
   if(id==='toy')this.guide(places.indexOf(room('toy')))
  }
  if(this.page==='toy'&&id==='play'){
   if(!this.toy||this.toy.done)this.toy=new CatGame(this.cat)
   this.toy.start();g.sound('bell')
  }
  if((this.page==='bed'||this.seated)&&id.startsWith('hour')&&wake[i]){
   this.hour=wake[i].h;this.clockTime=1;this.g.sound('bell')
   this.g.hour=this.hour;this.g.save();this.say(wake[i].name+'　·　灯还亮着')
  }
  if(this.page==='vinyl'&&id.startsWith('tune')&&allowedBand(i,g.profile)){
   g.prefs.radio=i;g.sleeve=-1;this.radioDirty=true
  }
  if(this.page==='vinyl'&&id.startsWith('song')&&g.profile.sleeves.includes(i)){
   this.collection=i;g.playAt=g.t;g.sleeve=i
  }
 }
 private escort(p:Driver,dt:number){
  const goal=this.steps[0],u=this.area,d=dist(u,goal)
  const rate=Math.min(4.758,Math.max(1.375,this.moving+dt*8.3))
  const distance=Math.min(d,rate*dt)
  this.leadTime+=dt
  if(d>.001){
   const turnTo=heading(u,goal)
   p.yaw=turn(p.yaw,turnTo,15.31,dt)
   this.roomYaw=turn(this.roomYaw,turnTo,6.65,dt)
   this.pitch=decay(this.pitch,.16,6,dt)
   p.x+=distance*(goal.x-u.x)/d;p.z+=distance*(goal.z-u.z)/d
   p.speed=this.moving=rate;p.step+=distance*2.73
  }
  if(d<=distance+.001){
   const end=where(goal)
   p.x=end.x;p.z=end.z
   this.steps.shift()
   if(!this.steps.length&&this.target){
    const dest=this.target
    this.stopFeet();this.halt()
    p.yaw=this.roomYaw=dest.yaw
    if(dest.id!=='lift')this.enter(dest)
    else this.say('按 E 乘电梯下楼。')
   }
  }
 }
 private move(p:Driver,k:Input,dt:number){
  if(this.steering&&(k.gas||k.steer)){
   this.halt();this.say('已接手',.824)
  }
  if(this.steering){this.escort(p,dt);return}
  const speed=k.boost?5.371:2.9
  const rate=speed/Math.max(1,Math.hypot(k.steer,k.gas)),u=this.area
  const v=offset(at(0,0),k.view,rate*k.gas,rate*k.steer)
  p.vx=decay(p.vx,v.x,15.2,dt);p.vz=decay(p.vz,v.z,15.2,dt)
  const start=at(u.x,u.z)
  push(u,p.vx*dt,p.vz*dt)
  if(u.x===start.x)p.vx=0
  if(u.z===start.z)p.vz=0
  const length=dist(start,u),m=where(u)
  this.moving=p.speed=length/dt
  p.x=m.x;p.z=m.z;p.y=high
  p.step+=length*2.795
  if(p.speed>.163)p.yaw=turn(p.yaw,heading(start,u),15.65,dt)
 }
 reset(){
  this.close();this.g.p.move(fromRoof)
  this.roomYaw=fromRoof.yaw
 }
 tick(k:Input,dt:number){
  const p=this.g.p
  this.elapsed+=dt;this.poseTime+=dt;this.previewTime+=dt
  this.timeLeft=Math.max(0,this.timeLeft-dt)
  this.wave=Math.max(0,this.wave-dt*.577)
  this.clockTime=Math.max(0,this.clockTime-dt*.81)
  this.stroking=Math.max(0,this.stroking-dt)
  if(this.intro>0){this.intro-=dt;if(this.intro<=0)this.skip();return}
  if(this.page==='toy'&&this.toy){
   const r=this.toy,beat=r.index
   if(r.tick(dt,k)==='finish')this.completeGame(r)
   if(r.index!==beat)this.g.sound('bell')
   return
  }
  if(this.page==='scope'){
   this.roomYaw+=k.steer*dt*1.077/this.zoom
   this.pitch=clamp(this.pitch-k.gas*dt*.87/this.zoom,-.563,1.355)
  }
  this.cat.walk(dt,this.area,p.yaw,this.home.friend,this.page==='cat')
  if(this.walking)this.move(p,k,dt)
  else this.stopFeet()
 }
}
