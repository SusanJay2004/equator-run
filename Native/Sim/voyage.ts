import {PerspectiveCamera,Euler,Vector3} from 'three'
import {Manifest,gangOrigin,escapeBy} from '../../src/sg/crossing'
import {dockEntry,cruiseAngle,pad,launch,landward,jetty} from '../../src/sg/port'
import {byId,type Waypoint} from '../../src/sg/places'
import {B} from '../../src/sg/cut'
import {roomName,shipTransfer,landing} from '../../src/liner'
import {sleeveNear,sleeves,destinations} from '../../src/vinyl'
import {Purser} from '../../src/purser'
import {onFloor,rhythms} from '../../src/reception'
import {TideRaid} from '../../src/tide'
import {raidLens} from '../../src/tideLens'
import {stepKeys} from '../../src/backbeat'
import {finale} from '../../src/undertow'
import {clamp,wrap,turn,dist,sin,type Pose} from '../../src/math'
import type {Input} from '../../src/motion'
import {Excursion,lens,type Ticket} from './excursion'
import type {Frame} from './desk'
import type {Driver,ControlFrame} from './driver'
import type {SceneProps} from './sceneProps'
import {stageShip} from './voyageStage'

export function voyageTickets(g:Driver,door:Waypoint):Ticket|undefined{
 if(door.id!=='liner'&&door.id!=='tide')return
 const db=g.save.profile
 const stroll={head:'登船参观',tag:'自由行',note:'三层甲板、泳池、舞会与六间唱片室',go:()=>new Voyage(g,false)}
 const story={head:'潮汐行动',tag:db.tideBest.filter(Boolean).length+' / 4',note:'午夜登船，取回母盘。选不同的登船和离船路线可抵达四个结局。',go:()=>new Voyage(g,true)}
 return {title:'潮汐号',latin:'TIDELINE  /  MARINA SOUTH',detail:'已收录 '+db.sleeves.length+' / 6 张黑胶。选择地点后，船员会带路。',rows:[
  ...door.id==='tide'?[story,stroll]:[stroll,story],
  ...destinations.map((d,n)=>({head:d.name,tag:d.slot<0?'领航':db.sleeves.includes(n)?'已收藏':'黑胶 '+d.badge,
   note:d.slot<0?'U 切换领航，按方向键接管':sleeves[n].hint,go:()=>new Voyage(g,false,n)}))
 ]}
}
const edge=(k:string)=>k==='Space'||k==='Enter'?k:/^(Up|Down|Left|Right)$/.test(k)?'Arrow'+k:/^\d$/.test(k)?'Digit'+k:'Key'+k
const exitHint='Esc 离船'
export class Voyage extends Excursion{
 trip!:Manifest
 guide?:Purser
 raid?:TideRaid
 override readonly retry=true
 dance=0
 sleeve=-1
 end?:{pay:number;value:number}
 private camera=new PerspectiveCamera()
 private cam={yaw:0,pitch:0,lookTime:0,walkView:0}
 private restoreSky?:()=>void
 private transfer?:'heli'|'boat'
 private voice=''
 private away=false
 left?:Vector3
 right?:Vector3
 constructor(g:Driver,readonly mission:boolean,private target=-1){super(g)}
 start(){
  const {g}=this,{i}=g,{sky}=i
  const from=dockEntry(i.p)
  this.restore=i.borrow()
  if(this.mission){
   const {weather,hour,mode}=sky
   this.restoreSky=()=>{sky.setTime(mode,hour);sky.weather=weather;sky.step(i.p,0,Date.now(),true)}
   this.raid=new TideRaid(true,escapeBy)
   sky.setTime('hold',this.raid.hour);sky.weather='after'
  }else this.guide=new Purser()
  this.trip=new Manifest(i,this.raid,gangOrigin(this.mission?'walk':from))
  this.trip.effect=q=>{
   const [clip,amp,speed]:[import('../../src/sg/soundCues').Cue,number,number]=({
    note:['latch1',.194,1.432],step:['boot5',.233,1.028],mistake:['peel',.148,.663],radar:['pulse0',.216,1.641],
    breach:['door',.385,.693],laser:['pulse0',.271,1.198],down:['blow3',.34,.824],cell:['latch0',.216,1.344],
    parry:['latch3',.498,1.545],hurt:['gasp0',.32,1],mark:['latch2',.263,1.04],alarm:['pulse0',.462,.556],
    take:['unlock',.31,1.249],cut:['swish',.279,.692],lift:['latch2',.259,.536],lock:['latch1',.276,1.234],
    flare:['swish',.46,.62],hit:['blow5',.417,.707],rocket:['crash',.41,.62],chord:['unlock',.42,.917],orient:['latch3',.175,1.478]
   } satisfies Record<import('../../src/tide').RaidCue,[import('../../src/sg/soundCues').Cue,number,number]>)[q]
   this.g.sound.effect(clip,amp,speed)
  }
  i.follow.set(i.p.yaw,0)
  i.parked.push({...i.p.car(),...pad,id:-72,mode:'heli',yaw:cruiseAngle-Math.PI*.5,power:0,durability:100,boost:100},
   {...i.p.car(),...launch,id:-73,mode:'boat',power:0,durability:100,boost:100})
  this.cut()
  sky.step(i.p,0,Date.now(),true)
  if(this.target>=0)this.lead()
 }
 override leave(){super.leave();this.restoreSky?.()}
 private lead(){
  const v=this.guide!,p=this.trip.p
  if(p.air)return
  if(v.active){v.cancel();return}
  this.target=v.toggle(p,this.target,this.g.save.profile.sleeves)
  if(this.target<0)this.g.notify('先走到平整的甲板上')
  this.dance=0
 }
 private use(mount=false){
  const p=this.trip.p,c=shipTransfer(p),{g}=this
  if(c==='lift'||c==='launch'){
   this.transfer=c==='lift'?'heli':'boat';g.endTour();return
  }
  if(mount)return
  const n=sleeveNear(p)
  if(n>=0){
   this.guide!.cancel();this.target=-1
   const db=g.save.profile
   this.sleeve=n
   if(!db.sleeves.includes(n)){
    db.sleeves.push(n)
    const all=db.sleeves.length===6,pay=all?880:160
    db.money+=pay;g.changes++
    g.notify((all?'已收齐六张黑胶':sleeves[n].name+'　'+db.sleeves.length+' / 6')+'  +S$ '+pay,2.93)
   }else g.notify(sleeves[n].hint,3.6)
  }else if(!p.air&&onFloor(p)){
   this.guide!.cancel()
   this.dance=(this.dance+1)%4
  }else if(dist(p,landing)<4.64&&!this.guide!.active)g.endTour()
  else this.lead()
 }
 private check(){
  const {raid:r,g}=this
  if(!r)return
  if(r.snapped){
   g.i.follow.set(g.i.p.yaw)
   r.snapped=false
   this.cam.lookTime=0;g.warp++
  }
  if(!this.away&&this.trip.offshore){
   this.away=true;g.i.parked.length=0;this.cut()
  }
  if(!r.gameOver&&r.until>0&&r.voice!==this.voice){
   this.voice=r.voice;g.notify(this.voice,r.until)
  }
  if(r.until<=0)this.voice=''
  if(!this.end&&r.gameOver){
   const db=g.save.profile,k=r.slot
   const receipt=r.receipt(!db.tideBest[k])
   db.tideBest[k]=Math.max(receipt.value,db.tideBest[k]);db.money+=receipt.pay;g.changes++
   this.end=receipt;g.notify('')
  }
 }
 key(k:string){
  const {g,trip:t,raid:r}=this
  if(this.end){if(['E','Space','Enter'].includes(k))g.endTour();return}
  if(r){
   if(t.key(edge(k))){this.check();return}
  }else{
   if(k==='U')this.lead()
   if(k==='E'||k==='F')this.use(k==='F')
   if(k==='R'){
    t.p.move(landing);this.guide!.cancel();this.dance=0;this.target=-1
    g.i.follow.set(jetty.yaw);g.warp++
   }
   if(k==='X'&&!t.p.air)t.p.crouch=!t.p.crouch
  }
  if(k==='V'){g.i.follow.change();g.warp++}
 }
 override look(f:ControlFrame){
  if(this.raid?.locksCamera)return
  const {follow}=this.g.i
  if(f.dx||f.dy){this.cam.lookTime=2.15;follow.look(f.dx,f.dy,!this.trip.offshore)}
  if(f.scroll)follow.scroll(f.scroll)
 }

 step(input:Input,dt:number){
  const {trip:t,g,guide:v,raid:r}=this,p=t.p,{i}=g,{follow}=i
  this.cam.lookTime=Math.max(0,this.cam.lookTime-dt)
  if(!this.cam.lookTime&&(v?.active||r?.pilot.active))follow.yaw=turn(follow.yaw,i.p.yaw,4.62,dt)
  let k={...input,view:wrap(follow.yaw-(t.offshore?0:cruiseAngle)),cameraFoot:!t.offshore}
  if(r){
   t.advance({...k,fire:r.phase==='fight'&&(input.strafe<0||!!input.attack)},dt)
   i.sky.setTime('hold',r.hour%24)
   this.check()
   return
  }
  if(v?.active){
   const action=v.input(p,k,dt)
   if(typeof action==='string'){
    const d=destinations[this.target]
    if(action==='lost')g.notify('领航暂停，走出窄处再按 U')
    else if(d){
     p.yaw=d.p.yaw
     follow.set(p.yaw+cruiseAngle)
     g.notify('已抵达　'+d.name)
     this.target=-1
    }
    v.cancel()
   }else k={...k,...action}
  }
  t.advance(k,dt)
  if(p.speed>.249||p.air||!onFloor(p))this.dance=0
  if(p.z<872.1)g.endTour()
 }
 compose(a:Frame,dt:number){
  const {g,raid:r,trip:t,camera:c,cam:m}=this,f=g.i.follow
  const dance=this.dance||r?.step
  this.left=this.right=undefined
  if(dance&&a.foot)a.rig.set(g.resolve().sample({clock:g.i.clock,phase:0,speed:0,street:true,routine:dance}))
  if(!r)return
  const fight=r.phase==='fight'||r.phase==='down'&&r.failure==='fight'
  const disc=r.phase==='needle'&&r.age>=2.9
  if((disc||fight)&&a.foot){
   const actor=g.resolve(),b=actor.actor.flex,w=r.fight
   const angle=fight&&w?w.lift:0
   const kick=fight&&w?w.kick*.239-.571*sin(Math.PI*clamp(w.charge/1.235)):0
   for(const i of [0,1]){
    const s=i?1:-1,j=i?B.armR:B.armL
    b[j].rotation.set(disc?.459:i?1.075+angle+kick:.578,-s*(disc?.303:.186),.046*s,'ZXY')
    b[j+1].rotation.set(disc?1.198:i?.821:1.611+angle,-s*.202,-s*.252)
    b[j+2].rotation.set(-.24,.196*s,-.036*s)
    b[j+3].rotation.z=-s*.983
    const finger=b[j+3]
    finger.updateWorldMatrix(true,false)
    const world=new Vector3(0,-.01,.022).applyMatrix4(finger.matrixWorld)
    if(i)this.right=world
    else this.left=world
   }
   a.rig.set(actor.pack())
  }
  if(!(fight||r.card||r.movie||r.phase==='groove'||r.phase==='tune'||r.gameOver))return
  c.aspect=g.camera.aspect
  m.walkView=f.mode;m.pitch=-f.tilt;m.yaw=wrap(f.yaw-(t.offshore?0:cruiseAngle))
  if(!r.gameOver)raidLens(r,t.p,c,m,dt,g.motion>0)
  const rot=new Euler().setFromQuaternion(c.quaternion,'YXZ')
  const {x,y,z}=c.position,base={x,y,z,yaw:-rot.y}
  lens(a,{...t.offshore?base:landward(base),pitch:rot.x,roll:rot.z,fov:c.fov})
  a.hide=fight&&f.mode===2
  if(fight){f.yaw=wrap(m.yaw+cruiseAngle);f.tilt=-m.pitch}
 }
 override props(s:SceneProps){stageShip(this,s)}
 status(){
  const {g,trip:t,raid:r}=this,p=t.p,db=g.save.profile
  if(!r){
   const n=sleeveNear(p),b=shipTransfer(p)
   const label=roomName(p),d=destinations[this.target],guided=this.guide!.active
   const prompt=b==='lift'?'F  驾驶直升机':b==='launch'?'F  驾驶快艇':
    n>=0?'E  '+(db.sleeves.includes(n)?'查看封套':'收藏黑胶')+' · '+sleeves[n].name:
    onFloor(p)?'E  '+(this.dance?'切换舞步 · '+rhythms[this.dance-1]:'加入舞池'):
    guided?'U  停止领航   Shift  加快':dist(p,landing)<4.64?'W  登船    E  回码头':'U  请船员领航'
   return {header:'潮汐号',label,detail:'黑胶 '+db.sleeves.length+' / 6',body:guided&&d?'正前往 '+d.name+'　·　'+Math.round(dist(p,d.p))+' m':this.sleeve>=0?sleeves[this.sleeve].hint:'R 回到入口　·　V 视角　·　'+exitHint,prompt}
  }
  const header='潮汐行动',phase=r.phase
  if(this.end){
   const [label,story]=finale[r.slot]
   return {header,label,body:story,detail:this.end.value+' 分　+S$ '+this.end.pay,prompt:'Enter  返回码头'}
  }
  if(r.movie){
   const [,,label,body]=r.subtitle
   return {header,label,body,prompt:'E  跳过片段'}
  }
  if(r.card){
   const entry=phase==='invite'
   return {header,label:entry?'选择登船路线':'选择撤离路线',body:entry?'1  假面舞会　　2  无声航道':'1  驾驶快艇　　2  直升机',prompt:'按 1 或 2 选择'}
  }
  if(phase==='down')return {header,label:r.broken,body:'R  检查点　·　'+exitHint,prompt:'E  重新开始'}
  if(phase==='groove'){
   const b=r.dance!,tap=stepKeys[b.step],now=Math.abs(b.lead)<=b.margin
   return {header,label:tap?'舞步  '+tap+'    '+(now?'现在按下':b.lead.toFixed(2)+' s'):'尾奏',detail:b.hits+' / 12',meter:clamp(1-b.lead*.66),body:'跟随节拍按 W A S D　·　命中八拍获得回声',prompt:now?tap+'  现在':'R  重试'}
  }
  if(phase==='tune'){
   const b=r.dial!
   return {header,label:b.stage===3?'频率已锁定':b.caught?'锁定  ·  现在按 E':'对齐波段  '+Math.round(57.296*b.delta)+'°',detail:b.stage+' / 3',
    body:'指针接近 0° 时按 E　·　失误 '+b.errors+' 次',meter:clamp(1-Math.abs(b.delta)/Math.PI),prompt:'E  调谐　R  重试'}
  }
  if(phase==='fight'){
   const w=r.fight!
   return {header,label:'护卫机  '+w.wave+' / 3　护甲 '+Math.round(w.hp),detail:'弹匣 '+w.magazine+' / '+w.pulse,
    meter:w.hp/100,body:w.banner>0?w.toast:w.protected?'先击落两侧的护航机':'J 或鼠标左键发射　Q 切换　K 格挡',prompt:w.nearBolt<.42&&w.cool<=0?'K  反射来袭脉冲':w.charge?'充能中':'按住 J  射击'}
  }
  if(phase==='chase'){
   const c=r.chase!
   return {header,label:c.air?'越城 · 空中航道':'破浪 · 海上航道',detail:c.i+' / '+c.gates.length+'　'+Math.ceil(c.countdown)+' s',
    meter:clamp(p.durability/100),body:c.banner>0?c.detail:c.coPilot?'副驾驶转向　·　按住 W 前进、Shift 加速':c.controls,
    prompt:c.window?'K  释放干扰弹':'U  '+(c.coPilot?'手动转向':'副驾驶接管')}
  }
  const q=r.goal!
  return {header,label:q.title,detail:q.deck+'　'+Math.round(dist(p,q.p))+' m',body:phase==='wire'?r.alarm?'警报已响，继续前进':'X 蹲下，按住 W 穿过红光':'U 领航　·　Shift 加快　·　R 检查点',
   prompt:r.near(p)?'E  '+q.action:phase==='wire'?'X  蹲下':r.pilot.active?'U  停止领航':'U  领航'}
 }
 exit():Waypoint{
  const door=byId('liner')!
  if(this.transfer==='heli')return {...door,...pad,y:pad.y+.432,yaw:cruiseAngle-Math.PI*.5,mode:'heli',title:'飞行甲板'}
  if(this.transfer==='boat')return {...door,...launch,mode:'boat',title:'接驳快艇'}
  return door
 }
}
