import {Excursion,lens,type Ticket} from './excursion'
import {Inlay,murals} from '../../src/inlay'
import {Service,serviceTime} from '../../src/hawker'
import {plates} from '../../src/nightMenu'
import {onShift} from '../../src/nightOut'
import {findStall,standNumber,atCounter} from '../../src/sg/venues/stalls'
import {quayCounters} from '../../src/sg/quayCounters'
import {postcards,bazaarMenus,filled,imprint,supper} from '../../src/sg/islandGuide'
import type {Waypoint} from '../../src/sg/places'
import type {Input} from '../../src/motion'
import type {Moment} from '../../src/sg/moment'
import type {Frame} from './desk'
import type {SceneProps} from './sceneProps'
import type {Driver} from './driver'

export function craftTickets(g:Driver,d:Waypoint):Ticket|undefined{
 const db=g.save.profile
 if(d.id.startsWith('quay-')){
  const counter=quayCounters.find(t=>t.spot.id===d.id)
  if(counter){
   const {dish}=counter
   const title=d.z>2420?'布拉尼码头':'吉宝码头'
   return {title:d.title,latin:dish.english,detail:title+'  /  堂食　用餐后加快氮气回充',
    rows:[{head:'点一份'+dish.dish,tag:'S$ '+dish.price,note:dish.english,go:()=>new Receipt(g,d,'quay',dish.index)}]}
  }
 }
 if(d.group==='海岛'){
  const rows:Ticket['rows']=[]
  const post=postcards.find(v=>v.spot.id===d.id),taste=bazaarMenus.find(v=>v.spot.id===d.id)
  if(post)rows.push({head:'盖上'+post.name+'邮戳',tag:db.passport&1<<post.index?'已收藏':'邮筒',note:post.tip,go:()=>new Receipt(g,d,'post',post.index)})
  if(taste)rows.push({head:'点一份'+taste.dish,tag:'S$ '+taste.price,note:taste.english,go:()=>new Receipt(g,d,'beach',taste.index)})
  for(const q of postcards)if(q!==post)rows.push({head:q.name,tag:db.passport&1<<q.index?'已收藏':'前往',note:q.tip,go:()=>q.spot})
  for(const q of bazaarMenus)if(q!==taste)rows.push({head:q.dish+' · '+q.name,tag:db.flavors&1<<q.index?'已品尝':'S$ '+q.price,note:q.english+'  /  海星街市',go:()=>q.spot})
  return {title:'圣淘沙旅行手册',latin:'SENTOSA  /  '+filled(db.passport)+' OF 9  +  '+filled(db.flavors)+' OF 8',
   detail:'选好邮筒或摊位后跟着导航走，到了按 E 盖章或点餐，集齐一套就有奖励',rows}
 }
 if(d.id==='peony')return {title:d.title,latin:'KATONG / PERANAKAN TILES',
  detail:'方向键移动，E 选取或换位，Q 旋转，X 撤销，V 看原画，J 提示　进度自动保存',rows:murals.map((m,n)=>({
   head:m.name,tag:db.ceramics[n].solved?'最佳 '+db.ceramics[n].best:'S$ '+m.price,note:m.rule,go:()=>new Ceramics(g,d,n)
  }))}
 if(d.id==='hawker'){
  const clock=g.i.sky.hour,nearest=atCounter(g.i.p)
  const menu=plates.map((_,id)=>id)
  if(nearest&&onShift(nearest.i,clock))menu.unshift(...menu.splice(nearest.dish,1))
  const row=(i:number)=>findStall(g.i.p,clock,i)
  const eat=menu.map(n=>({
   head:plates[n][0]+'  ·  '+standNumber(row(n).i),tag:'S$ '+plates[n][2],note:plates[n][4],go:()=>new Receipt(g,d,'hall',n)
  }))
  const cook=plates.map((q,j)=>({
   head:'帮厨 · '+q[0],tag:db.night.best[j]+' 分',note:q.slice(5).join('  /  '),go:()=>new Kitchen(g,d,j)
  }))
  return {title:'旧机场路熟食中心',latin:'51 OLD AIRPORT ROAD  /  '+filled(db.night.tastes)+' OF 6',
   detail:'吃饱后氮气回充得更快　前六项是菜单，往下选帮厨，三口灶交给你 48 秒',rows:[...eat,...cook]}
 }
}

abstract class Counter extends Excursion{
 get quietRadar(){return true}
 get shelter(){return true}
 protected at={x:0,z:0,y:0}
 protected picture=0
 protected table=true
 protected result?:Moment
 constructor(g:Driver,readonly door:Waypoint){super(g)}
 get finished(){return !!this.result}
 start(){
  const {i}=this.g
  this.restore=i.borrow()
  this.at={x:i.p.x,z:i.p.z,y:Math.max(138,i.p.y+18)}
  this.g.warp++
 }
 protected draw(s:SceneProps,key:number,id:number,x:number,y:number,z:number,heading=0,w=1,h=w,d=w){
  s.put(33600+key,id,{x:this.at.x+x,z:this.at.z+z},this.at.y+y,heading,0,0,w,h,d)
 }
 props(s:SceneProps){
  if(!this.table)return
  this.draw(s,0,191,0,0,0)
  for(const sign of [-1,1])s.lamp(751+sign,{x:this.at.x+sign*1.244,z:this.at.z-.578},
   this.at.y+1.573,sign>0?0xffdfad:0xe2f4ff,127,4.056,.392)
  if(this.picture)this.draw(s,1,this.picture,0,.067,0,-.061,1.695,.9,1.695)
 }
 compose(a:Frame){
  if(!this.table)return
  const {x,y,z}=this.at
  const u=Math.max(1,1.39/this.g.camera.aspect)
  lens(a,{x,y:y+3.583*u,z:z+.008,yaw:0,pitch:-Math.PI/2+.0022,roll:0,fov:42.52})
  a.hide=true
 }
 key(k:string){
  if(k==='F'||this.finished&&(k==='E'||k==='Enter'||k==='Space'))this.g.endTour()
  else this.press(k)
 }
 protected press(_k:string){}
 step(_k:Input,_dt:number){}
 status():Moment{return this.result!}
 exit(){return this.door}
}
export class Receipt extends Counter{
 constructor(g:Driver,d:Waypoint,readonly kind:'post'|'hall'|'beach'|'quay',readonly index:number){super(g,d)}
 start(){
  super.start()
  const {g,index:n,kind}=this,db=g.save.profile
  let label='',detail='',body='',amount=0
  if(kind==='post'){
   this.table=false
   amount=imprint(db,n)
   label=postcards[n].name+' · '+(amount===1280?'九枚齐了':amount?'已盖章':'已收藏')
   detail='圣淘沙旅行手册 · '+filled(db.passport)+' / 9'
   body=postcards[n].tip
  }else if(kind==='quay'){
   const row=bazaarMenus[n]
   label=row.dish;detail=row.name+'  ·  '+row.english
   this.picture=253+n
   if(db.money>=row.price){
    amount=-row.price
    db.money+=amount;g.nourished=218
    body=['叻沙叶最后才撒，香气最足','撕开脆边，蘸点咖喱','黄油还凉，吐司正烫','辣椒酱在小碟里','先搅匀底下的椰糖','沙爹刚离炭火','香蕉叶一打开就闻到香兰味','掰开面包，小心烫手'][n]+'　·　氮气回充加快'
   }else body='余额不足，留着下次再来'
  }else if(kind==='beach'){
   const row=bazaarMenus[n],v=supper(db,n)
   label=row.dish;detail=row.name+'  ·  海星街市'
   this.picture=253+n
   if(v){amount=v.reward-row.price;g.nourished=218;body=v.reward?'八味全齐  ·  奖励 S$ 760':'海岛风味 '+filled(db.flavors)+' / 8  ·  回充加快'}
   else body='余额不足，先去红邮筒盖章吧'
  }else{
   const dish=plates[n],price=dish[2],row=findStall(g.i.p,g.i.sky.hour,n)
   label=dish[0];detail=standNumber(row.i)+'  ·  '+dish[1];this.picture=247+n
   if(!onShift(row.i,g.i.sky.hour))body='摊位已打烊'
   else if(db.money>=price){
    const first=!(db.night.tastes&1<<n)
    db.night.tastes|=1<<n
    amount=(first&&db.night.tastes===63?860:0)-price
    db.money+=amount;g.nourished=248
    body=amount>0?'六味齐了  ·  奖励 S$ 860':dish[4]
   }else body='余额不足，可以先帮厨'
  }
  if(amount){
   g.changes++
   g.sound.effect(amount>0?'unlock':'latch3',.322,1.043)
  }
  this.result={header:kind==='post'?'旅行邮戳':'桌上风味',label,detail,body,prompt:'E  返回街面',
   award:amount?(amount>0?'+':'−')+'S$ '+Math.abs(amount):''}
 }
}


export class Ceramics extends Counter{
 readonly art:Inlay
 readonly retry=true
 private turn=0
 constructor(g:Driver,d:Waypoint,n:number){
  super(g,d)
  this.art=new Inlay(g.save.profile.ceramics,n)
 }
 protected press(k:string){
  const a=this.art
  if(k==='R'){
   if(a.confirm){a.reset();this.g.changes++;this.g.sound.effect('door',.242,1.353)}
   else a.confirm=true
   return
  }
  if(a.confirm){a.confirm=false;return}
  if(a.done){if(k==='E'||k==='Enter')this.g.endTour();return}
  if(k==='V'){a.peek=!a.peek;return}
  if(k==='X'){if(a.undo())this.g.changes++;return}
  if(k==='J'){a.mark();this.g.changes++;return}
  if(a.peek)return
  if(k==='Left'||k==='Right')a.step(k==='Left'?-1:1,0)
  if(k==='Up'||k==='Down')a.step(0,k==='Up'?-1:1)
  if(['Left','Right','Up','Down'].includes(k))this.g.sound.effect('floor0',.072,1.713)
  const changed=k==='Q'?a.rotate():k==='C'?a.rotate(-1):['E','Enter','Space'].includes(k)?a.pick(a.cursor):false
  if(changed){
   this.turn=.223
   this.g.sound.effect('latch0',.249,1.616)
   this.g.changes++
   if(a.done){
    this.g.save.profile.money+=a.payout
    this.g.sound.effect('unlock',.287,1.155)
   }
  }
 }
 step(_k:Input,dt:number){this.turn=Math.max(0,this.turn-dt)}
 status(){
  const a=this.art,q=a.q,done=a.done
  const label=a.m.name+'  ·  '+a.placed+' / '+a.cells.length
  const header='南屏花砖工坊  /  '+a.m.en
  const detail=q.moves+' 步  ·  提示 '+q.helps+' 次'+(q.best?'  ·  最佳 '+q.best:'')
  const body=a.confirm?'再按 R 打乱重拼，其他按键取消':a.peek?'正在查看原画':done?a.m.story:
   a.suggested||'方向键移动  ·  V 原画  ·  X 撤销  ·  J 提示'+(a.index===1?'':'  ·  Q 旋转')
  const prompt=a.confirm?'R  重拼':a.peek?'V  返回':done?'E  返回街面':!a.index?'E  旋转':a.chosen<0?'E  选择':'E  换位'
  return {header,label,detail,body,prompt,award:done&&a.payout?'+S$ '+a.payout:''}
 }
 props(s:SceneProps){
  super.props(s)
  this.draw(s,1,192,0,0,0)
  const a=this.art,n=a.m.n,width=1.857/n,t=this.turn/.223
  const offset=193+[0,9,25][a.index]
  const center=(j:number)=>width*(j-(n-1)/2)
  for(let i=0;i<a.cells.length;i++){
   const code=a.peek?4*i:a.cells[i],index=code>>2
   const x=center(i%n),z=center(Math.floor(i/n))
   const moving=!a.peek&&(a.from===i||a.to===i),slerp=t*t*(3-2*t)
   const from=moving?(i===a.to?a.from:a.to):i
   const x0=center(from%n),z0=center(Math.floor(from/n))
   const lift=moving?Math.sin(Math.PI*t)*(i===a.to?.136:.065):0
   const h=(a.chosen===i&&!a.peek?.154:.105)+lift
   const angle=Math.PI/2*((code%4)-(moving?a.spin*slerp:0))
   this.draw(s,20+index,offset+index,x+(x0-x)*slerp,h,z+(z0-z)*slerp,angle)
   if(a.peek||a.done)continue
   const tag=a.chosen===i?1:a.cursor===i?0:i===a.mate||i===a.hint?2:code===4*i?3:-1
   if(tag>=0)this.draw(s,50+i,243+tag,x,h,z,0,width)
  }
 }
}
export class Kitchen extends Counter{
 readonly service:Service
 constructor(g:Driver,d:Waypoint,n:number){
  super(g,d);this.service=new Service(n)
 }
 protected press(k:string){
  const v=this.service
  if(k==='Space'||k==='Enter'){v.toggle();return}
  if(!/^[1-3]$/.test(k))return
  const cue=v.hit(+k-1)
  if(cue==='served')this.g.sound.effect('unlock',.302,1.661)
  else if(cue==='miss')this.g.sound.effect('blow1',.279,.78)
  else if(cue!=='idle')this.g.sound.effect('latch2',.263,cue==='perfect'?1.59:1.169)
 }
 step(_:Input,dt:number){
  const v=this.service
  if(!v.running||this.finished)return
  const call=v.tick(dt)
  if(call==='miss')this.g.sound.effect('latch0',.148,.636)
  if(call==='finish'){
   const pay=v.settle(this.g.save.profile.night)
   this.g.save.profile.money+=pay;this.g.changes++
   this.g.sound.effect('unlock',.344,.928)
   this.result={header:'旧机场路  /  收市',label:'出餐 '+v.served+' 份  '+('★'.repeat(v.stars)),detail:v.score+' 分'+(v.record?'  ·  新纪录':''),
    body:'正好 '+v.perfect+' 次  ·  最长连击 '+v.chain+'  ·  失误 '+v.mistakes,prompt:'E  返回街面',award:'+S$ '+pay}
  }
 }
 status(){
  if(this.result)return this.result
  const v=this.service,first=v.stations.findIndex(t=>t.center),best=first>=0?first:v.stations.findIndex(t=>t.hot)
  const label='出餐 '+v.served+' 份  ·  '+v.remaining.toFixed(1)+' s'
  const detail=v.score+' 分  /  连击 '+v.combo+'  /  × '+v.multiplier.toFixed(2)
  const body=v.running?v.stations.map((s,j)=>String(j+1)+' '+(s.lit>.03?s.flash:s.ready?s.text:'备料')).join('   ·   '):
   '从左到右按 1 2 3，指针进入绿区按键，金色为正好'
  const prompt=!v.running?v.now?'Space  继续':'Space  开工':best<0?'Space  暂停':String(1+best)+'  '+v.stations[best].text
  return {header:'旧机场路  /  帮厨',label,detail,body,prompt,meter:v.remaining/serviceTime}
 }
 props(s:SceneProps){
  super.props(s)
  this.service.stations.forEach((b,j)=>{
   const x=.633*(j-1),key=12+10*j
   this.draw(s,key,261,x,.043,0)
   this.draw(s,key+1,247+b.dish,x,.115,-.267,0,.479,.557,.479)
   const angle=(b.progress-.5)*4.986
   this.draw(s,key+2,b.center?264:b.hot?263:262,x,.185,.215,angle)
   const arc=b.dish*4+b.step
   this.draw(s,key+3,arc?268+arc:265,x,.161,.215,(b.aim-.5)*4.986-Math.PI/2)
   for(let h=0;h<4;h++)this.draw(s,key+4+h,h<b.step?268:h===b.step&&b.ready?267:266,x+(h-1.5)*.12,.113,.493)
   if(b.hot)s.lamp(761+j,{x:this.at.x+x,z:this.at.z+.218},this.at.y+.496,b.center?0xffb454:0x3fffc6,9,.711,.12)
  })
 }
}
