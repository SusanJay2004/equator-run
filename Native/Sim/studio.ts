import {Vector3} from 'three'
import {clips,type Cue} from '../../src/sg/soundCues'
import {Match} from './match'
import {Flat,type HomeHost} from '../../src/flat'
import {Motor,type Input} from '../../src/motion'
import {fromRoof,point,places,inside,room,type Interaction} from '../../src/apartment'
import {furnishings,growing,readyIn,trophies,wake,plantings} from '../../src/address'
import {roof105} from '../../src/sg/venues/terrace'
import {selection} from '../../src/wardrobe'
import {clamp} from '../../src/math'
import {model} from '../../src/habitats'
import {StudioRig} from './studioRig'
import type {Waypoint} from '../../src/sg/places'
import type {Ticket} from './excursion'
import type {Frame} from './desk'
import type {SceneProps} from './sceneProps'
import type {Moment} from '../../src/sg/moment'
import type {Driver,ControlFrame} from './driver'

const pos=(x:number,z:number)=>({x:roof105.x+x,z:roof105.z+z})
const photoNames=['湾畔蓝调','星耀瀑布','影城开门','鱼尾狮的夜','南洋蜂巢','金沙午后','大学城','灯光秀','擎天树','跨海小火车','潮间带的家','市集的猫','犀鸟','摩天轮','雨漩涡','清晨喷泉']
const sounds=['静音','落雨声','鸟鸣','港湾','街坊','陶艺工坊']
export function studioTickets(g:Driver,d:Waypoint):Ticket|undefined{
 if(d.id!=='home')return
 const a=g.save.profile.flat
 const entries:[string,string,Interaction?][]=[
  ['上楼回家',furnishings[a.design].name],['去衣帽间','衣柜','wardrobe'],['看看柑仔','亲密度 '+a.pet,'cat'],
  ['屋顶菜圃','香兰 / 辣椒 / 酸柑','garden'],['阳台看海','望远镜','scope'],['在客厅歇一会儿','沙发','couch']
 ]
 return {title:'南窗工作室',latin:'105 LORONG 1  /  TOA PAYOH',detail:'进门后按 M 选房间。E 使用身边的物件，V 切换视角，C 唤猫。按 R 返回上一步，Esc 下楼。',
  rows:entries.map(([head,tag,to])=>({head,tag,go:()=>new Studio(g,d,to)}))}
}

export class Studio extends Match implements HomeHost{
 readonly retry=true
 readonly p=new Motor(fromRoof)
 readonly prefs={radio:0}
 readonly home:Flat
 private lensRig=new StudioRig()
 private side=0
 private forward=0
 private last=''
 sleeve=-1
 playAt=-30
 get t(){return this.g.i.clock}
 get profile(){return this.g.save.profile}
 get paper(){
  const id=this.profile.river.window
  if(this.home.page!=='desk'&&this.home.home.frame<0&&/^EQR_[0-9]{13}\.png$/.test(id))return Number(id.slice(4,-4))
 }
 get hour(){return this.g.i.sky.hour}
 set hour(v:number){
  const {sky,p}=this.g.i
  sky.setTime('hold',v);sky.step(p,0,Date.now(),true)
  this.profile.hour=sky.hour
  this.g.warp++
 }
 get nourished(){return this.g.nourished}
 set nourished(n:number){this.g.nourished=n}
 get studio(){return true}
 get shelter(){const h=this.home;return h.intro<=0&&inside(h.area)&&h.page!=='scope'}
 get record(){return this.prefs.radio}
 get roomTone():Cue|undefined{return ([undefined,'monsoon','forest','naval','foyer','ceramic'] as const)[this.record]}
 get optic(){return this.home.page==='scope'}
 save(){this.g.changes++}
 sound(k:Parameters<HomeHost['sound']>[0]|Cue,gain?:number,rate?:number){
  if(k in clips)return super.sound(k as Cue,gain,rate)
  const name=k==='snap'?'latch0':k==='land'?'splash':k==='enter'?'door':k==='win'||k==='bell'?'unlock':k==='grab'?'latch1':k==='stamp'?'latch2':'swish'
  this.g.sound.effect(name,.18,k==='bell'?1.5:1)
 }
 constructor(g:Driver,d:Waypoint,private first?:Interaction){
  super(g,d,roof105)
  this.p.mode='foot';this.home=new Flat(this)
 }
 start(){
  super.start()
  this.arrive()
  if(this.first){
   this.home.skip()
   this.home.guide(places.indexOf(room(this.first)))
  }
 }
 private arrive(){
  const {home:h,g}=this,{p}=g.i
  Object.assign(p,pos(h.area.x,h.area.z),{y:roof105.y,yaw:h.roomYaw,speed:h.moving,stride:h.moving,step:this.p.step})
  g.i.follow.yaw=h.roomYaw
 }
 private count(){
  switch(this.home.page){
   case 'plan':return places.length
   case 'salon':return furnishings.length
   case 'wardrobe':return this.profile.closet.length
   case 'garden':case 'cat':return 3
   case 'desk':return photoNames.length
   case 'cabinet':return 9
   case 'bench':case 'bed':case 'couch':return wake.length
   case 'vinyl':return sounds.length
   default:return 1
  }
 }
 private select(i:number){
  const q=this.home,n=this.count()
  const j=q.focus=(i+n)%n
  if(q.page==='salon')q.act('see'+j)
  if(q.page==='wardrobe')q.act('kit'+this.profile.closet[j])
  if(q.page==='garden')q.collection=j
  if(q.page!=='salon')q.timeLeft=0
  this.g.sound.effect('latch0',.112,1.863)
 }
 private take(action:string){
  const h=this.home,t=h.signal
  if(h.act(action)==='leave'){this.g.endTour();return}
  if(t!==h.signal)this.g.warp++
 }
 protected press(k:string){
  const h=this.home
  if(h.intro>0){this.take('skip');return}
  if(k==='R'){
   if(h.steering)this.take('use')
   else if(h.walking)this.g.endTour()
   else this.take('back')
   return
  }
  if(k==='M'){this.take('map');return}
  if(k==='V'&&(h.seated||h.walking)){this.take('view');return}
  if(k==='F'){this.g.expose();this.sound('snap');return}
  if(h.walking){
   if(k==='C')h.call()
   if(k==='E'||k==='Enter')this.take('use')
   return
  }
  if(h.page==='scope'){
   if(['Up','Right','E'].includes(k))this.take('plus')
   if(['Down','Left','Q'].includes(k))this.take('minus')
   return
  }
  if(h.page!=='toy'){
   if(k==='Left'||k==='Up'||k==='A'||k==='W'||k==='Q'){this.select(h.focus-1);return}
   if(k==='Right'||k==='Down'||k==='D'||k==='S'||k==='C'){this.select(h.focus+1);return}
   if(/^[1-8]$/.test(k)&&Number(k)<=this.count()){this.select(Number(k)-1);return}
  }
  if(k!=='E'&&k!=='Enter'&&k!=='Space')return
  const j=h.focus
  switch(h.page){
   case 'plan':this.take('go'+j);break
   case 'salon':this.take('design');break
   case 'wardrobe':this.take('wear');break
   case 'desk':
    h.home.frame=j;h.say('挂好了，客厅正在展示「'+photoNames[j]+'」。')
    this.save();this.sound('snap');break
   case 'garden':this.take('seed'+j);break
   case 'kitchen':this.take('kopi');break
   case 'cat':this.take(['stroke','follow','toy'][j]);break
   case 'toy':this.take('play');break
   case 'couch':case 'bench':case 'bed':this.take('hour'+j);break
   case 'vinyl':this.prefs.radio=j;h.say('留声机　·　'+sounds[j]);this.sound('stamp');break
   default:this.take('back')
  }
 }
 look(f:ControlFrame){
  const h=this.home
  if(h.minigame&&h.toy){
   const u=h.toy
   if(f.dx||f.dy)u.aim(u.lure.x+f.dx*6.52,u.lure.z-f.dy*5.36)
  }else if(h.walking||h.seated||h.page==='scope'){
   const scale=h.page==='scope'?1/h.zoom:1
   h.roomYaw+=f.dx*scale
   h.pitch=clamp(h.pitch-f.dy*scale,-.713,.986)
   if(f.scroll&&h.page==='scope')this.take(f.scroll>0?'minus':'plus')
  }
 }
 protected play(k:Input,dt:number){
  const h=this.home
  const yaw=h.roomYaw
  h.tick({...k,view:yaw},dt)
  if(h.walking&&!h.steering)this.p.yaw=h.roomYaw
  const amount=Math.max(1,Math.hypot(k.steer,k.gas))
  this.side=h.steering?0:k.steer/amount
  this.forward=h.steering?1:k.gas/amount
  if(this.last!==h.page){
   this.last=h.page;this.g.warp++
   if(h.page==='desk')h.focus=Math.max(0,h.home.frame)
   if(h.page==='vinyl')h.focus=this.prefs.radio
  }
  this.arrive()
  this.outfit=h.displayKit
 }
 protected pose(a:Frame,dt:number){
  const h=this.home,p=this.p
  this.lensRig.aim(h,dt,this.cam)
  const actor=this.frame(),body=actor.group
  const bench=h.page==='bench',sofa=h.page==='couch',wardrobe=h.page==='wardrobe'
  const x=bench?14.44:sofa?-5.514:wardrobe?-7.699:h.area.x
  const z=bench?11.334:sofa?5.57:wardrobe?-.185:h.area.z
  const yaw=sofa?-Math.PI/2:bench?Math.PI:wardrobe?-Math.PI/2:p.yaw
  body.position.set(x,h.seated?.715-.346*actor.scale:0,z)
  body.rotation.set(0,-yaw,0,'YXZ')
  actor.pose({clock:this.t,speed:h.moving,phase:p.step,street:!h.seated,axisX:this.side,axisF:this.forward,
    seated:+h.seated,rest:+h.seated,portrait:wardrobe?.843:0,look:h.seated?.27*Math.sin(h.elapsed*.54):0})
  this.outfit=h.displayKit
  a.hide=!h.showBody
 }

 props(s:SceneProps){
  const h=this.home,a=h.home,t=this.t,y=roof105.y
  const prop=(key:number,id:number,x=0,v=0,z=0,yaw=0,size=1)=>s.put(36500+key,id,pos(x,z),y+v,yaw,0,0,size,size,size)
  prop(4,403)
  if(h.showBody){
   const feet=this.hero.actor.flex
   for(const k of [15,18]){
    const at=feet[k].getWorldPosition(new Vector3())
    const scale=1+clamp((at.y-y-.12)*3.)
    s.put(36650+k,404,at,y+.031,this.p.yaw,0,0,.342*scale,1,.579*scale,2)
   }
  }
  prop(0,292);prop(1,295+h.design);s.put(36502,293,pos(-7.53,5.42),y+2.813,-t*2.14,0,0,1,1,1,2)
  const frame=h.page==='desk'?h.focus:a.frame
  if(this.paper)prop(3,441+this.profile.river.tint)
  else if(frame>=0)prop(3,338+frame)
  for(const [j,q] of trophies(this.profile).entries())if(q.earned)prop(10+j,302+j)
  for(const [j,v] of a.garden.entries())if(v.time>=0)
   prop(20+j,311+j*9+Math.floor(growing(v,j,this.profile.time)*8))
  const q=h.cat
  const c=model('cat',{...pos(q.x,q.z),y:y+.013+.218*q.pounce,yaw:q.yaw},1.061,4,q.time)
  c.walk=clamp(q.speed/1.053);c.step=q.step;c.stretch=q.stretch*.81;c.pounce=q.pounce;c.rest=q.nap;c.tail=.41*q.tail
  c.tilt=.194*q.meow+.174*Math.sin(11.333*h.stroking)*Math.min(1,h.stroking*3)
  c.gaze=.147*Math.sin(q.time*2.14)+.172*q.meow
  s.animals.unshift(c)
  s.put(36751,q.pounce>.18?405:404,c,y+.031,q.yaw,0,0,.459,1,.974,2)
  const toy=h.toy
  if(toy){
   const p=toy.now
   if(p)prop(31,300,p.x,.246+.056*Math.sin(h.elapsed*4.41),p.z,-.651*Math.sin(h.elapsed*2.829))
   if(!toy.done)prop(32,299,toy.lure.x,.063,toy.lure.z)
   if(toy.hold>0)prop(33,301,q.x,.24+(.51-toy.hold)*1.39,q.z,h.elapsed*8,Math.max(.03,toy.hold*2))
  }
  let n=0
  const lamp=(x:number,b:number,z:number,k:number,power:number,r:number,w=.39)=>s.lamp(36800+n++,pos(x,z),y+b,k,power,r,w)
  lamp(-7.53,2.529,5.42,0xffd09a,317,6.48)
  lamp(2.617,2.047,6.843,0xffdebb,214,5.517)
  lamp(-1.75,2.695,3.433,0xffe4c6,265,5.9)
  lamp(-9.651,1.784,5.367,0x9bebff,62,3.07,.567)
  lamp(-1.636,1.967,-1.666,0xffc57e,148,3.26)
  lamp(-2.851,2.831,-3.861,0xffedc9,229,4.52)
  lamp(2.182,2.631,-2.344,0xffe4cd,309,5.17)
  lamp(3.812,1.789,-.26,0x97eeff,48,2.81)
  lamp(-7.941,2.647,-1.871,0xffdfb1,292,4.61)
  lamp(-9.412,1.473,-3.919,0xffb666,104,3.056,.249)
  lamp(-8.678,1.987,.036,0xbceaff,79,2.733)
  lamp(4.041,2.156,2.54,0xffce99,132,4.14)
  lamp(-1.189,2.76,7.864,0xbde8ff,184,4.23)
  lamp(-2.149,1.89,7.666,0xffd8a8,86,2.46)
  lamp(13.67,2.723,5.501,0xffd8b9,272,5.352)
  lamp(14.248,2.66,10.124,0xffcb99,91,4.958)
  for(const x of [-15.44,-19.77,-24.01]){
   lamp(x,2.646,3.634,0xffd5ae,153,5.63)
   lamp(x,2.79,-1.91,0xbbeeff,182,5.299)
  }
 }
 protected info():Moment{
  const h=this.home,q=h.page,a=h.home,i=h.focus
  const header='南窗工作室  /  105 LORONG 1'
  if(h.intro>0)return {header,label:'大巴窑 · 105 号楼',detail:'回家第 '+a.visits+' 次',body:'风从南窗进来。',prompt:'E  跳过'}
  if(h.walking){
   const t=h.target,n=h.closest
   return {header,label:t?'前往  ·  '+t.name:n?.name??(inside(h.area)?'家里':'天台花园'),detail:furnishings[h.design].name+'    '+(h.view?'第一人称':'跟随视角'),
    body:h.timeLeft>0?h.message:t?'WASD 接手   ·   R 停下':'M 选房间   ·   V 视角   ·   C 唤猫   ·   Esc 下楼',
    prompt:t?'E  停下':n?'E  使用':'M  房间'}
  }
  let label=q==='plan'||q==='walk'?'去哪里':room(q).name
  let detail='',body='← → 选择   ·   R 返回',prompt='E  确定',meter:number|undefined
  if(q==='plan'){detail=(i+1)+' / '+places.length+'     '+places[i].name;body='← → 选地点   ·   E 自动带路   ·   R 返回';prompt='E  出发'}
  if(q==='salon'){
   const f=furnishings[h.design],owned=a.keys.includes(h.design)
   detail=f.name+'   '+(owned?'已拥有':'S$ '+f.cost)
   prompt=h.asked?'E  确认购入':owned?'E  换用':'E  购买'
   if(h.asked)body='花费 S$ '+f.cost+' 购入「'+f.name+'」  ·   R 取消'
  }
  if(q==='wardrobe'){detail=selection(h.displayKit).name+'  ·  '+(i+1)+' / '+this.profile.closet.length;prompt='E  换上'}
  if(q==='desk'){detail=photoNames[i]+'   '+(i+1)+' / 16';prompt='E  挂画'}
  if(q==='garden'){
   const crop=plantings[i],v=a.garden[i],left=readyIn(v,i,this.profile.time)
   detail=crop.name+'    '+(left<0?'待种植':!left?'成熟':left+' 秒')+'    已收获 '+v.count+' 次'
   prompt='E  '+(left<0?'播种':!left?'收获':v.water?'查看':'浇水')
   meter=growing(v,i,this.profile.time)
  }
  if(q==='cabinet'){
   const all=trophies(this.profile),v=all[i]
   detail=v.name+'    '+(v.earned?'已陈列':'待收集')
   body='← →   '+v.desc;prompt='R  返回'
  }
  if(q==='vinyl'){detail=sounds[i]+'   ·   城市原声';prompt='E  播放'}
  if(q==='kitchen'){detail='咖啡加炼乳   ·   回充 240 秒';body='R 返回';prompt='E  冲一杯'}
  if(q==='bed'||h.seated){detail='休息到'+wake[i].name;prompt='E  休息';body='← → 选时间   ·   '+(h.seated?'V 视角   ·   ':'')+'R 起身'}
  if(q==='scope'){detail=h.zoom.toFixed(1)+' ×';body='鼠标取景   ·   滚轮或 Q E 变焦   ·   F 拍摄';prompt='R  返回'}
  if(q==='cat'){
   label='柑仔   ·   亲密度 '+a.pet
   detail=['摸摸头',a.friend?'让它自己逛逛':'让它跟着我','去天台玩逗猫棒'][i]
  }
  if(q==='toy'&&h.toy){
   const t=h.toy
   label='天台逗猫   '+t.index+' / 10'
   detail=t.left.toFixed(1)+' 秒     '+t.score+' 分'
   body=t.done?'最佳 '+a.toyBest+'   ·   本次 +S$ '+t.award:'用鼠标或 WASD 移动光点吸引柑仔   ·   Shift 加速'
   prompt=t.done?'E  再来':h.minigame?'R  停下':'E  开始';meter=t.left/36
  }
  return {header,label,detail,prompt,body:h.timeLeft>0?h.message:body,meter}
 }
}


// Developer capture, using the normal renderer and room actions.
export function studioReel(g:Driver,d:Waypoint,j:number){
 const t=new Studio(g,d),{home:h}=t
 g.board(t)
 const {sky}=g.i
 sky.weather=[4,9,11,15,16,20,21].includes(j)?'rain':'after'
 sky.setTime('hold',[4,9,11,15,16,20,21].includes(j)?20.99:j===18?8.123:17.56)
 sky.step(g.i.p,0,Date.now(),true)
 if(!j)return
 h.skip()
 if(j===24){
  const p=t.p
  p.move(point(-5.019,3.889,-1.861))
  h.roomYaw=-1.861;h.pitch=-.012;h.view=1
  return
 }
 const n=j<=14?j-1:j<=17?1:j===21?8:j===22?2:j===23?12:-1
 if(n>0){
  const v=places[n]
  t.p.move(point(v.x,v.z,v.yaw));h.roomYaw=v.yaw
  if(v.id==='cat'){h.cat.x=-1.61;h.cat.z=6.636;h.cat.yaw=2.833}
  if(v.id==='cabinet'){
   t.profile.ending=1;t.profile.tideBest[0]=1;t.profile.roofBest[0]=1
   t.profile.flat.toyBest=1144;t.profile.slide.perfect=true
  }
  if(v.id==='garden'){
   t.profile.time=302;t.profile.flat.garden.forEach((p,i)=>{p.water=true;p.time=127-i*3})
  }
  h.use()
  if(v.id==='salon'&&j>14)h.act('see'+(j-14))
  if(v.id==='desk'&&j>14)h.home.frame=2
  if(v.id==='toy')h.act('play')
  if(j===21||j===23)h.view=1
 }else if(n<0){
  t.p.move(point(2.671,2.39,-1.829))
  h.roomYaw=-1.829;h.pitch=.118
  if(j===19)h.view=1
  if(j===20)h.plan()
 }
}
