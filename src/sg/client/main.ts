import {StreetAudio} from '../streetAudio'
import {rememberGuest} from '../inbetween'
import {Team} from './team'
import {icons} from './icons'
import {Album} from './album'
import {bikeModel} from '../../motion'
import {Photograph} from './photograph'
import {Gallery} from './gallery'
import {SkySettings} from './settings'
import {el,progress,fill,ink,visible,busy,painted,toast,fullscreen,fault} from './dom'
import {singapore,hhmm} from '../climate'
import {Journal} from '../book'
import {Runtime} from './runtime'
import {Controls,Handler} from './controls'
import {HUD} from './hud'
import {IslandMap} from './map'
import {castStyles} from '../costume'
import {Waypoint,landing,byId,entryFrame} from '../places'
import {readAddress,locateAddress} from '../street/address'
import {goldenShoe} from '../island'
import {Guidance} from '../guidance'
import {cameraLabels} from '../follow'
import type {Route} from '../network'
import {menu} from './pages'
import {DriveLog} from '../life/driveLog'
import {driveIn,pits} from '../servicePads'
import {runUp} from '../life/radioSites'
import {Trace} from '../life/trace'
import {chessLink} from '../venues/courtyard'
import {Rooms} from './rooms'
import {Agenda} from './agenda'
import {Run} from '../life/run'
import {Career} from '../life/career'
import {storyScreen} from './screenplay'
import {fold} from './ui'

const automatic=()=>matchMedia('(pointer:coarse)').matches||navigator.maxTouchPoints>0&&innerWidth<960
const frequency=1/60
type Panel=''|'pause'|'map'|'more'|'credits'|'settings'|'sky'|'story'|'help'|'garage'|'actor'|'camera'|'records'|'online'|'album'|'jobs'|'rooms'
export class Session implements Handler{
 readonly book=new Journal()
 readonly sound=new StreetAudio(this)
 readonly controls=new Controls(this)
 readonly options=new SkySettings(this)
 readonly gallery=new Gallery(this)
 readonly album=new Album(this)
 readonly photo=new Photograph(this)
 r!:Runtime
 nav!:Guidance
 map!:IslandMap
 hud!:HUD
 career!:Career
 readonly agenda=new Agenda(this)
 readonly team=new Team(this)
 readonly rooms=new Rooms(this)
 trace!:Trace
 log!:DriveLog
 private leave?:()=>void
 ready=false
 busy=false
 panel:Panel=''
 private stack:Panel[]=[]
 private selection=0
 private queued=''
 private last=0
 private run=0
 private saveAt=0
 private titleAt=0
 private crashed=false
 private warn=false
 private redraw=0
 private tabs=Array.from(document.querySelectorAll<HTMLButtonElement>('#start button'))
 get title(){return !this.ready||this.r.titleMode}
 get touch(){return automatic()||this.book.visual.screen.touch}
 get playing(){return !this.busy&&!this.title&&!this.panel}
 get streetInput(){return this.freeLook&&!this.rooms.active&&!this.career?.playing&&!this.agenda?.active&&this.point.swim<=.1}
 get armed(){return !!this.i?.street.hands.drawn}
 get freeLook(){return this.playing&&(!this.rooms.active||this.rooms.active.id==='street')&&this.point.mode==='foot'&&el('dialog').hidden}
 get i(){return this.r.i}
 get g(){return this.book.visual}
 get db(){return this.book.profile}
 get point(){return this.i.p}
 constructor(){
  icons()
  const entry=new URL(location.href)
  if(entry.searchParams.has('look')&&this.link()&&this.book.stageLight(entry.searchParams.get('look')||'')&&location.protocol!=='file:'){
   entry.searchParams.delete('look')
   history.replaceState(null,'',entry.pathname+entry.search+entry.hash)
  }
  if(__DEV__)(window as any).er=this
  this.tabs.forEach((b,j)=>b.addEventListener('pointerenter',e=>{if(e.pointerType==='mouse')this.pick(j)}))
  const check=()=>fill('sg-date',hhmm(singapore().hour)+'<small>SGT</small>')
  check();setInterval(check,10000)
  this.chapter()
  addEventListener('resize',()=>{
   if(!this.ready)return
   this.r.markResize();this.redraw=12;this.visibility()
  })
  addEventListener('pagehide',()=>this.save())
  addEventListener('hashchange',()=>{if(!this.ready)return;const t=this.link();if(t)void this.go(t);else if(!this.rooms.active)this.agenda.hash()})
  el('view').addEventListener('webglcontextlost',e=>{
   e.preventDefault();this.save()
   this.crashed=true;this.sound.quiet()
   fault('显卡连接中断。请关闭其他高负载应用再重新载入。')
  })
 }
 chapter(){ink('chapter-count',this.db.chapter>=8?'已通关':String(this.db.chapter+1).padStart(2,'0')+' / 08')}
 private pick(index:number){
  this.selection=(index+this.tabs.length)%this.tabs.length
  this.tabs.forEach((n,j)=>n.classList.toggle('chosen',this.selection===j))
 }
 private link(){
  if(location.hash.startsWith('#mix='))return byId('mix')
  if(location.hash.startsWith('#bay='))return byId('letters')
  if(location.hash.startsWith('#dash='))return byId('dash')
  if(location.hash.startsWith('#ride='))return byId('wake')
  const id=location.hash.slice(1).toLowerCase()
  return chessLink()??readAddress(id)??byId(id)
 }
 async launch(){
  progress(2,'检查图形设备')
  const direct=this.link()
  this.r=await Runtime.create(this.book,direct?landing(direct):undefined)
  if(this.queued||!this.link())this.r.ensureTitle()
  const r=this.r,i=r.i
  this.sound.bind(i)
  this.nav=r.navigation
  this.log=new DriveLog(i,this.db,this.nav,()=>this.save())
  this.trace=r.trace
  this.map=new IslandMap(this.nav,(cmd,t,path)=>{
   if(!t)return
   const enter=()=>{
    if(cmd==='start'&&(t.group==='磁带'||t.group==='测速'||t.group==='检修')){
     const pit=pits.find(p=>p.id===t.id)
     void this.go(pit?driveIn(pit):runUp(t)).then(()=>{if(this.playing)this.nav.set(t)})
    }else void this.go(t,cmd==='route',path)
   }
   if(this.career.live||this.agenda.active){
    this.leave=enter
    fold('返回自由漫游？','会结束当前路段并保留主线进度。','继续前往','transfer')
   }else enter()
  },()=>!this.title?this.point:
   this.book.run.last??{...goldenShoe,y:i.r.floor(goldenShoe.x,goldenShoe.z),mode:'car'})
  this.hud=new HUD(r,this.nav)
  this.team.install()
  this.career=new Career(i,()=>this.db,this.nav,{
   save:()=>this.save(),note:(s,t)=>this.hud.note(s,t),
   open:()=>this.show('story',false),
   refresh:()=>{this.r.d.invalidate();this.visibility()}
  })
  this.calibrate()
  i.onReset=msg=>toast(msg)
  this.ready=true
  el('still').classList.add('done')
  el('status').classList.add('ready')
  fill('phase',this.touch?'轻触选项进入城市':'<kbd>↑</kbd><kbd>↓</kbd> 选择 &nbsp; <kbd>Enter</kbd> 确认')
  ink('amt','')
  this.visibility()
  this.last=performance.now()
  requestAnimationFrame(this.draw)
  if(this.queued){
   busy('')
   this.command(this.queued)
   this.queued=''
  }else{
   if(this.agenda.hash())return
   const to=this.link()
   if(to)void this.go(to)
  }
 }
 private alerts(){
  if(this.book.imported){
   this.book.imported=false
   toast('已继承旧档的进度与车库。新地图从罗敏申路出发，旧档单独保留。',5800)
  }else if(this.book.unreadable)toast('无法读取本地存档。游戏暂时不会覆盖它，可以在设置里导出进度。',6300)
 }
 calibrate(){
  const c=this.controls,g=this.g
  c.look=g.look;c.inverted=g.mirrorY
 }
 changed(weather=false,resize=false){
  this.calibrate()
  if(this.ready)this.r.apply(resize,weather)
  this.book.config()
  this.redraw=12
  this.visibility()
 }
 save(){
  if(!this.ready||this.title||this.busy||this.crashed)return
  if(!this.book.write(this.i,!this.agenda.active&&!['ember','spiral','dash','liner','tide','roofs','train','relay','bus36'].includes(this.rooms.active?.id??''))&&!this.warn){
   this.warn=true
   toast('本地存储不可用，请从设置导出存档。',4100)
  }
  this.saveAt=performance.now()+14200
 }
 refresh(){this.visibility()}
 private visibility(){
  const play=this.playing&&!this.rooms.active,touch=this.touch
  if(!this.freeLook)this.controls.releaseAuto()
  document.body.dataset.stage=this.title?'title':'city'
  document.body.classList.toggle('hand',touch)
  if(!this.ready)return
  visible('intro',this.title&&!this.panel)
  visible('panel',!!this.panel)
  visible('play',play&&this.g.screen.hud)
  if(!play||!this.g.screen.hud)this.trace.run(false)
  this.controls.show(this.point.mode,play&&touch,false,this.point.bike,!!this.career?.patrol.heat,this.agenda.run?.ticket.kind==='yard')
 }
 private release(){
  if(this.photo.active)this.photo.close()
  if(this.gallery.showing)this.gallery.close()
  if(this.panel==='map')this.map.close()
  if(this.panel==='sky')this.options.preview(false)
  el('panel').removeAttribute('data-rotate')
 }
 show(k:Panel,push=true){
  if(this.busy||!this.ready)return
  const prev=this.panel
  this.release()
  if(push&&prev&&prev!==k)this.stack.push(prev)
  this.controls.clear()
  this.panel=k
  this.run=0
  this.redraw=10
  this.visibility()
  const panel=el('panel')
  panel.className=k
  panel.scrollTop=0
  if(!k){panel.replaceChildren();this.r.restartRate();return}
  if(k==='online')this.team.paint()
  else if(k==='rooms')this.rooms.paint()
  else if(k==='jobs')this.agenda.paint()
  else if(k==='story')storyScreen(this)
  else if(k==='album')this.album.open()
  else if(this.photo.active)this.photo.open()
  else if(this.gallery.showing)this.gallery.open(k==='garage')
  else if(k==='sky')this.options.sky()
  else if(k==='settings')this.options.settings()
  else if(k==='map')this.map.open([...this.log.pins(),...this.team.pins()])
  else menu(this,k)
 }
 close(all=false){
  if(!all&&this.panel==='album'&&this.album.back())return
  if(!all&&this.agenda.run?.report&&!this.stack.length){this.agenda.release(true);all=true;this.save()}
  if(this.panel==='story'&&this.career.page){
   if(this.career.page==='end'){this.career.page='';all=true}
   else if(!all){toast('请先选择一个选项');return}
  }
  if(all)this.stack.length=0
  this.show(this.stack.pop()||'',false)
 }
 async go(t?:Waypoint,route=false,path?:Route,mode:'free'|'story'|Run='free'){
  if(this.busy||!this.ready)return
  this.controls.clear()
  this.rooms.exit(true)
  const r=this.r,n=this.nav
  const initial=this.title
  const jump=t&&!route||initial
  const from=this.panel
  try{
   this.busy=true
   if(jump&&!route&&t?.id.startsWith('inside-')){
    const door=locateAddress(this.i.atlas,t)
    t=door?this.rooms.doors.destination(door):byId('street')
    if(!door)toast('这处门牌已变更，已改到罗敏申路。',4300)
   }
   if(jump){
    busy(t&&!route?t.title:this.book.run.last?'返回上次位置':'罗敏申路')
    await painted()
    const to=route||!t?undefined:entryFrame(t,innerWidth/Math.max(1,innerHeight))
    const origin=to||this.book.run.last||goldenShoe
    await r.v.arrive(origin,(t,k,n)=>{
     ink('travel-phase',n?'载入街区  '+k+' / '+n:t<1?'合成地标':'准备出发')
    })
    if(!r.visit(to?landing(to):undefined)){
     if(initial)r.returnTitle()
     this.busy=false;busy('')
     this.visibility()
     toast('这里没有合适的落点。试试附近的道路或从空中查看。',4200)
     return
    }
    if(to?.tilt)this.i.follow.look(0,-to.tilt,to.mode==='foot')
    this.i.populate()
    this.i.sky.step(this.i.p,0,Date.now(),true)
    r.d.invalidate()
    r.render(0)
    await painted()
    if(t&&!route&&t.id.startsWith('walkin-'))await this.rooms.doors.showcase.arriving(t.id)
    if(initial)this.alerts()
   }
   this.career.stop()
   this.agenda.release(!jump)
   if(t&&route)n.set(t,initial?undefined:path)
   else if(jump)n.set()
   this.busy=false
   this.close(true);busy('')
   this.last=performance.now()
   this.hud.welcome(this.last)
   if(t&&mode==='free')this.hud.note((route?'导航至  ':'')+t.title+'   /   '+t.en,3.55)
   if(mode==='story')this.career.begin()
   else if(mode instanceof Run)this.agenda.begin(mode)
   if(jump){this.log.reset();this.save()}
   if(t&&!route&&mode==='free'&&(t.mode==='foot'||t.id==='spiral'||t.id==='dash'))this.rooms.open(t)
   if(this.link()&&location.protocol!=='file:')history.replaceState(null,'',location.pathname+location.search)
  }catch(e){
   this.busy=false;busy('')
   this.show(from,false)
   fault(e,'载入街区失败')
  }
 }
 private home(){
  if(this.title){this.close(true);return}
  this.save()
  this.career.stop()
  this.agenda.release()
  this.nav.set()
  this.rooms.exit(true)
  this.r.returnTitle()
  this.close(true)
  this.chapter();this.pick(0)
 }
 private actor(id:number){
  const a=castStyles[id]
  if(!a)return
  this.i.active=id
  this.r.d.invalidate()
  this.hud.note(a.name+'   /   '+a.title+' · '+a.series)
  this.save()
 }
 command(cmd:string,e?:Event){
  if(this.crashed||!cmd||this.busy)return
  if(cmd==='screen'){void fullscreen();return}
  if(!this.ready){this.queued=cmd;busy('准备进入城市',el('phase').textContent||'正在载入');return}
  const [op,v,b]=cmd.split('|')
  if(!el('dialog').hidden){visible('dialog',false);fill('dialog','')}
  if(cmd==='dismiss'){this.leave=undefined;return}
  if(cmd==='transfer'){const task=this.leave;this.leave=undefined;task?.();return}
  if(op==='lan'){this.team.action(v,b);return}
  if(this.rooms.handle(op,v,e,cmd))return
  if(this.agenda.handle(op,v,b)||this.agenda.input(cmd))return
  if(cmd==='drive-story'){void this.go(this.career.prepare().at,false,undefined,'story');return}
  if(cmd==='leave-story'){this.career.stop();this.close(true);this.save();return}
  if(op==='ending'){this.career.choose(+v);return}
  if((this.panel==='settings'||this.panel==='sky')&&this.options.command(op,v))return
  if(this.photo.active&&(op==='lens'||op==='flag')){this.photo.command(v,b);return}
  if(this.gallery.showing&&(op==='shop'||op==='flag')){this.gallery.command(v,b);return}
  if(op==='locate'){
   this.show('map')
   this.map.command('find',v)
   return
  }
  if(op==='print'){this.album.command(v,b);return}
  if(op==='geo'){if(v==='end'&&(this.career.playing||this.agenda.active))return;this.map.command(v,b);return}
  if(cmd==='close'){this.close();return}
  if(cmd==='resume'){this.close(true);return}
  if(cmd==='home'){this.home();return}
  const i=this.i,k=this.controls
  if(cmd==='go'){this.db.story=false;void this.go();return}
  if(cmd==='album'||cmd==='sky'||cmd==='help'||cmd==='map'||cmd==='credits'||cmd==='settings'||cmd==='more'||cmd==='story'||cmd==='online'||cmd==='records'){this.show(cmd);return}
  if(this.title)return
  if(op==='face'){this.actor(+v);return}
  const p=i.p
  if(cmd==='toggle'&&this.rooms.near?.id==='liner'&&this.rooms.use())return
  if(cmd==='use'&&(this.career.use()||this.rooms.use()))return
  if(cmd==='equip'&&this.streetInput){
   i.street.hands.toggle()
   this.hud.note(this.armed?this.touch?'雨燕 P9':'雨燕 P9   ·   右键瞄准   左键射击   Q 收枪':this.touch?'已收起':'徒手   ·   左键出拳',2.4)
   return
  }
  if(cmd==='bike'){
   if(p.mode==='heli'||p.mode==='boat')return
   if(this.career.live||this.agenda.active||this.career.patrol.heat||this.rooms.active){
    toast('在自由探索时叫摩托');return
   }
   const q=i.recall(bikeModel)
   if(q.effect){
    this.r.d.invalidate()
    this.hud.note('Kite 900R   ·   '+(this.touch?'轻按下车可步行':'F 下车   R 叫回座驾'),2.65)
    this.save();this.visibility()
   }else if(q.message)toast(q.message)
   return
  }
  if(cmd==='toggle'||cmd==='recall'){
   if(cmd==='recall'&&(this.career.recall()||this.rooms.descend()))return
   const s=this.career.stage
   if(cmd==='toggle'&&s){
    if((s.trigger==='land'||s.trigger==='dock')&&this.career.use())return
    if(p.mode==='boat'||p.mode==='heli'){toast('前往接驳点，或在主线菜单重新就位');return}
   }
   const q=cmd==='recall'?i.recall():i.toggle()
   if(q.hot){
    if(this.career.playing)this.career.patrol.start(1)
    else this.career.patrol.alert(p.model===6?3:1,'patrol')
   }
   if(q.effect){
    this.hud.note(q.vehicle||castStyles[i.active].name+' · 步行',2.18)
    this.save()
   }else if(q.message)toast(q.message)
   this.visibility()
   return
  }
  if(cmd==='view'){
   i.follow.change();this.hud.note(cameraLabels[i.follow.mode],1.66);this.r.d.invalidate()
   return
  }
  if(cmd==='hud'){
   this.g.screen.hud=!this.g.screen.hud;this.visibility();this.book.config()
   if(!this.g.screen.hud)toast('按 H 恢复界面')
   return
  }
  if(cmd==='counter'){this.g.counter=!this.g.counter;this.book.config();return}
  if(cmd==='mouse'){void k.pointer();return}
  if(cmd==='garage'&&this.career.live&&(this.career.patrol.heat||this.career.timer||p.mode==='boat'||p.mode==='heli')){toast('完成当前路段后即可换车');return}
  if(cmd==='pause'||cmd==='garage'||cmd==='actor'||cmd==='camera'){this.show(cmd);return}
  if(cmd==='use')this.show('more')
 }
 key(code:string,e?:KeyboardEvent){
  if(this.busy)return
  if(!el('dialog').hidden){
   if(code==='Escape'||code==='Backspace')this.command('dismiss')
   else if(code==='Tab'||code.startsWith('Arrow')){
    const btns=el('dialog').querySelectorAll('button')
    btns[document.activeElement===btns[0]?1:0]?.focus()
   }
   return
  }
  if(code==='F9'){void fullscreen();return}
  if(this.rooms.active&&!this.panel){this.rooms.active.key(code,e);return}
  if(this.panel){
   if(this.panel==='story'&&this.career.page==='choice'&&/^Digit[12]$/.test(code)){this.career.choose(+code.slice(-1)-1);return}
   if(code==='Escape'||code==='Backspace'){this.close();return}
   if(this.panel==='album'&&this.album.current&&(code==='ArrowLeft'||code==='ArrowRight')){
    this.album.command(code==='ArrowLeft'?'prev':'next');return
   }
   if(this.photo.active){this.photo.key(code);return}
   if(this.gallery.showing){this.gallery.key(code);return}
   if(this.panel==='map'){
    if(code==='KeyM')this.close()
    else this.map.inputKey(code)
    return
   }
   if(code==='KeyT'&&this.panel==='sky'){this.close();return}
   if(code==='KeyL'&&this.panel==='online'){this.close();return}
   if(code==='Tab'&&this.panel==='more'){this.close();return}
   if(code==='Enter'||code.startsWith('Arrow')||code==='Tab'){
    const buttons=Array.from(el('panel').querySelectorAll<HTMLButtonElement>('button:not(:disabled)')).filter(b=>b.clientWidth>0)
    if(code==='Enter'){
     if(document.activeElement instanceof HTMLButtonElement)document.activeElement.click()
     else buttons.find(b=>b.classList.contains('action-btn'))?.click()
     return
    }
    const at=buttons.indexOf(document.activeElement as HTMLButtonElement)
    const back=code==='ArrowUp'||code==='ArrowLeft'||e?.shiftKey
    buttons[(back?at+buttons.length-1:at+1)%buttons.length]?.focus()
   }
   return
  }
  if(code==='KeyL'&&(this.title||this.point.mode!=='heli')){this.command('online');return}
  if(code==='KeyY'&&this.team.connected&&!this.title){this.team.action('wave','');return}
  if(code==='KeyM'){this.command('map');return}
  if(code==='Tab'){this.command('more');return}
  if(code==='Slash'){this.command('help');return}
  if(this.title){
   if(code==='ArrowUp'||code==='KeyW')this.pick(this.selection-1)
   if(code==='ArrowDown'||code==='KeyS')this.pick(this.selection+1)
   if(code==='Enter'||code==='Space')this.command(this.tabs[this.selection].dataset.cmd!)
   return
  }
  if(code.match(/^Digit[1-4]$/)){this.actor(+code.slice(-1)-1);return}
  const cmd:Record<string,string>={Escape:'pause',KeyP:'camera',KeyH:'hud',KeyT:'sky',KeyV:'view',KeyC:'actor',KeyG:'garage',KeyF:'toggle',KeyR:'recall',KeyB:'bike',KeyQ:'equip',KeyE:'use',KeyJ:'pulse',KeyX:'crouch',KeyO:'mouse',F3:'counter'}
  this.command(cmd[code]||'',e)
 }
 drag(x:number,y:number){
  if(this.rooms.active){this.rooms.active.drag?.(x,y);return}
  if(this.photo.active){this.photo.drag(x,y);return}
  if(this.gallery.showing){this.gallery.drag(x,y);return}
  if(this.playing)this.i.follow.look(x*.00412,y*.00368,this.point.mode==='foot')
 }
 zoom(delta:number){if(this.rooms.active)this.rooms.active.zoom?.(delta);else if(this.photo.active)this.photo.zoom(delta);else if(this.gallery.showing)this.gallery.zoom(delta);else if(this.playing)this.i.follow.scroll(delta)}
 blur(){
  if(this.rooms.active){this.save();return}
  if(this.playing){
   this.save()
   this.show('pause')
  }
 }
 private play(now:number,dt:number){
  const r=this.r,i=this.i,k=this.controls,g=this.g,p=i.p
  i.sky.step(p,dt)
  this.run=Math.min(frequency*9,this.run+dt)
  this.rooms.nourished=Math.max(0,this.rooms.nourished-dt)
  const room=this.rooms.active
  if(room){
   const input=k.sample(room.id==='tide'?p.mode:'foot',room.yaw)
   while(this.run>=frequency&&this.rooms.active===room){
    this.run-=frequency
    i.advance(input,frequency,false)
    this.db.time+=frequency
    room.tick(input,frequency)
    if(this.rooms.active===room)this.sound.physics()
   }
   if(this.rooms.active===room)room.draw(dt,this.run/frequency)
   r.observe(now)
   if(now>this.saveAt)this.save()
   return
  }
  if(!this.freeLook)k.releaseAuto()
  const a=k.sample(p.mode,i.follow.yaw),job=this.agenda.run
  while(this.run>=frequency&&this.playing){
   this.run-=frequency
   const before=p.odometer
   k.takeAttack()
   for(const c of job?.cars??this.career.patrol.cars)rememberGuest(c,i.clock+frequency)
   i.advance(job?job.control(a):a,frequency,!job?.locked,!job&&!this.career.playing)
   this.sound.physics()
   if(this.rooms.nourished>0&&!job&&!this.career.live&&p.mode==='car'&&!a.boost)p.boost=Math.min(100,p.boost+5.6*frequency)
   this.log.step(frequency,p.odometer-before,job?.locked,!job&&!this.career.live)
   if(job)this.agenda.step(frequency,a)
   else this.career.update(frequency)
  }
  const units=job?.cars??this.career.patrol.cars
  i.others.length=r.v.guests.length=0
  for(const u of units){
   if(Math.abs(u.x-p.x)>735||Math.abs(u.z-p.z)>735)continue
   if(!u.echo)i.others.push(u)
   r.v.guests.push(u)
  }
  if(this.touch)this.controls.show(p.mode,true,false,p.bike,!!(this.career.patrol.heat||job?.ticket.kind==='heat'),job?.ticket.kind==='yard')
  this.trace.run(g.screen.hud,this.log.tape)
  this.rooms.doors.track(now)
  r.render(dt,{fraction:this.run/frequency,rear:!!k.has('KeyZ'),steady:g.reduced||!g.screen.shake})
  r.observe(now)
  if(g.screen.hud&&this.playing)this.hud.update(now,dt,this.touch,this.team.amend(this.rooms.hint(this.log.apply(job?.status()??this.career.status(this.touch)))))
  if(now>this.saveAt)this.save()
 }
 private draw=(now:number)=>{
  if(this.crashed)return
  const dt=Math.max(0,Math.min(.137,(now-this.last)/1000))
  this.last=now
  try{
   if(!document.hidden&&!this.busy){
    const r=this.r
    this.team.frame(now,dt)
    if(this.busy){this.sound.quiet();requestAnimationFrame(this.draw);return}
    this.controls.poll(dt,this.playing)
    if(this.panel==='sky'){
     this.options.refresh(now)
     if(this.title)this.i.sky.step(this.point,dt)
    }
    if(this.photo.active)this.photo.step(dt,now)
    else if(this.gallery.showing)this.gallery.render(dt)
    else if(this.panel==='map')this.map.draw()
    else if(this.title){
     const d=(now-this.titleAt)/1000
     if(d>=.03314){r.title(Math.min(.1,d));this.titleAt=now}
    }else if(this.playing)this.play(now,dt)
    else if(this.redraw>0||this.panel==='sky'||this.panel==='settings'){
     this.redraw--
     this.i.sky.step(this.point,dt)
     r.render(dt,{freeze:true,steady:true})
    }
    this.team.labels()
   }
   this.sound.frame(now)
  }catch(e){
   this.sound.quiet();this.save();this.crashed=true
   fault(e,'场景更新失败')
  }
  requestAnimationFrame(this.draw)
 }
}

const app=new Session()
if(__DEV__&&new URLSearchParams(location.search).has('preview'))progress(71,'准备光照与车流')
else void app.launch().catch(e=>fault(e,'启动失败'))
