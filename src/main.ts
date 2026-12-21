import {Finder,printRoll,recoverRoll} from './darkroom'
import {jerseys} from './peloton'
import {scooterPaint} from './filmRoute'
import {City} from './scene'
import {HomeUI} from './homeUI'
import {ParkUI} from './parkUI'
import {TeaUI} from './teaUI'
import {decodeScore} from './scorebook'
import {chessID} from './teaHouse'
import {chaseID} from './chase'
import {World} from './world'
import {pier} from './lotus'
import {exportGallery} from './gallery'
import {Game,JobId,Panel} from './game'
import {Storage,cleanProfile,readProfile,Profile} from './save'
import {Director,filters} from './director'
import {Rewind} from './rewind'
import {Panels,Tab,button} from './panels'
import {HUD,el,html,show} from './hud'
import {Soundscape,stationsFM} from './audio'
import {allowedBand,mixFrequency} from './nightSet'
import {frequency,hasMaster} from './midnight'
import {Controls} from './input'
import {tapeLines,tapes} from './content'
import {views} from './postcards'
import {stalls,Shift} from './food'
import {abs,clamp,clock,cos,lerp,max,min,round,sin} from './math'
import {Quality} from './render'
import {icon} from './icons'
import {Multiplayer} from './multiplayer'
import {Scoreboard} from './performance'
import {inputLane,laneKeys} from './concert'
import {ShellHUD,shellKey} from './shellHUD'
import {FilmHUD,filmKey} from './filmHUD'
import {PrintRoom} from './printRoom'
import {PearlHUD,pearlKey} from './pearlHUD'
import {PoolHUD,swimKey} from './poolHUD'
import {RallyHUD} from './rallyUI'
import {rallyKey} from './rallyKeys'
import {sparKeys} from './spar'
import {SparHUD} from './sparHUD'
import {RelayHUD} from './relayHUD'
import {RoofHUD} from './roofHUD'
import {roofId,rooftopRoutes,stairs} from './roofs'
import {gelamGate} from './gelam'
import {landing} from './liner'
import {RaidBoard} from './raidBoard'
import {neutral} from './vehicles'
import {PinHUD} from './pinHud'
import {buttons} from './pins'
import {amberLink,pointAt} from './amberVisit'
import {directoryKey} from './amberMenu'
import {currentCut,quayHash,quayKey,saveCut,shareCut} from './quayMenu'
import {renderRoll,takePicture,keepWindow,printCard,printOne} from './filmLab'
import {arrivalCard} from './arrival'
import {RiverHUD} from './riverHud'
import {MixerHUD,mixAction,mixKey} from './mixerHud'
import {warmUp} from './nightVoice'
import {inHouse,tavern} from './riverPlan'
import {dist,heading,turn,decay} from './math'
import {DeckBoard} from './deckBoard'
import {cabId,cabPoster,cabTalk} from './cabUI'
import {BayHUD,still} from './bayHUD'
import {BayShow,bayKeys,decodeBay} from './bay'
import {railViews} from './rail'
import {Fitting} from './fitting'
import {Cinema,challengeFrom} from './cinema'
import {StripBoard} from './stripBoard'
import {readDash} from './quarter'
import {WildBoard} from './wildBoard'
import {wildID} from './habitats'
import {contactSheet,liveView} from './wildPrint'

import {readLine,tideInvite} from './raceTrace'
import {FireHUD} from './fireHUD'
import {deskKey,deskPick,emberEntry} from './fireMenu'
import {eastVisits,katongEntry} from './eastTravel'
import {inlayKeys} from './inlayPrint'
import {heatMeters} from './eastPrint'
import {sendTrace} from './wakeDesk'
import {waters} from './regatta'
import {islandEntry,mailboxes} from './isle'
type State='title'|'loading'|'play'|'menu'|'garage'|'modal'|'photo'|'outfit'|'cinema'|'strip'
type Dialog=Panel|'confirmReplay'|'importOK'|'importFail'|'noSave'
const query=new URLSearchParams(location.search)
const waitPaint=()=>new Promise<void>(res=>requestAnimationFrame(()=>requestAnimationFrame(()=>res())))
function failure(e:unknown){
 const message=e instanceof Error?e.message:String(e)
 const fault=el('fault')
 if(!fault)return
 fault.textContent='赤道夜航遇到了问题\n\n'+message+'\n\n请用支持 WebGL 2 的浏览器重新打开，并检查硬件加速设置。'
 show('fault',true)
}
window.addEventListener('error',event=>{if(event.error)failure(event.error)})
window.addEventListener('unhandledrejection',event=>failure(event.reason))
class Application{
 storage=new Storage()
 prefs=this.storage.options()
 initial=this.storage.load()
 world=new World()
 g=new Game(this.world,this.initial||cleanProfile(),this.prefs)
 ui=new Panels(this.g,this.prefs)
 hud=new HUD(this.ui.map)
 board=new Scoreboard(i=>this.hotkey('Key'+laneKeys[i]))
 duelHUD=new SparHUD()
 shells=new ShellHUD()
 pinHud=new PinHUD()
 firefighter=new FireHUD()
 films=new FilmHUD()
 printer=new PrintRoom()
 figures=new PearlHUD()
 swimming=new PoolHUD()
 racketBoard=new RallyHUD()
 relayHUD=new RelayHUD()
 roofHUD=new RoofHUD()
 decks=new DeckBoard()
 finder=new Finder()
 wildlife=new WildBoard()
 house=new HomeUI()
 park=new ParkUI()
 tea=new TeaUI()
 private roofActive=false
 private raidBoard=new RaidBoard()
 outfit=new Fitting()
 theatre=new Cinema()
 private filmFrom:State='title'
 private invite=challengeFrom(location.hash,this.g.courses)
 letter=decodeBay(location.hash)
 bayHUD=new BayHUD(s=>this.bayAction(s))
 audio=new Soundscape(this.prefs)
 controls:Controls
 city?:City
 director?:Director
 strip?:StripBoard
 private dash=readDash(location.hash)
 private standalone=false
 rewind=new Rewind()
 net=new Multiplayer()
 private roomAt=0
 state:State='title'
 modal?:Dialog
 imported?:Profile
 autoQuality:Quality=2
 snap=true;touch=false;fps=0;frames=0;time=0
 private startTime=performance.now()
 private last=performance.now()
 private tick=0
 private lastMode=''
 private panelBeforeGarage:State='play'
 private frameCounter=0
 private lowFrames=0
 private highFrames=0
 private perf=false
 private started=false
 private mutedSave=false
 private lastMap=0
 private cameraDirty=false
 private pauseGuard=0
 constructor(){
  if(!allowedBand(this.prefs.radio,this.g.profile))this.prefs.radio=1
  el('city').addEventListener('pointerdown',e=>{if(this.state==='play'&&this.g.tide)this.raidBoard.pick(e)})
  this.controls=new Controls(k=>this.hotkey(k),(dx,dy)=>this.drag(dx,dy),delta=>{
   if(this.state==='play'&&this.g.cruise){this.g.cruise.magnify(clamp(delta*.041,-8,8));return}
   if(this.state==='play'&&this.g.home?.page==='scope')this.g.home.act(delta<0?'plus':'minus')
   if(this.state==='play'&&this.g.trip?.aim)this.g.trip.zoom(-delta*.00121)
   if(this.state==='photo')this.director?.zoom(delta)
    if(this.state==='play'&&this.g.wild&&!this.g.wild.logbook)this.g.wild.zoomBy(-delta*.00123)
   if(this.state==='garage')this.ui.zoom=clamp(this.ui.zoom*Math.exp(-delta*.0012),.71,2.83)
   if(this.state==='outfit')this.outfit.zoom(delta)
   if(this.state==='cinema')this.theatre.zoom(delta)
  })
  this.ui.invite=this.invite?.name||'';this.ui.dash=!!this.dash
  this.ui.cab=cabId(location.hash)
  this.ui.wild=wildID(location.hash)
  this.readChessLink();this.ui.chase=chaseID(location.hash)
  this.ui.roof=roofId(location.hash);this.ui.gelam=location.hash==='#gelam';this.ui.liner=location.hash==='#liner';this.ui.tide=location.hash==='#tide'
  this.ui.letter=!!this.letter;this.ui.title(!!this.initial)
  window.addEventListener('hashchange',()=>{
   this.letter=decodeBay(location.hash)
   this.ui.letter=!!this.letter
   this.invite=challengeFrom(location.hash,this.g.courses)
   this.dash=readDash(location.hash);this.ui.dash=!!this.dash
   this.ui.cab=cabId(location.hash)
   this.ui.wild=wildID(location.hash)
   this.readChessLink();this.ui.chase=chaseID(location.hash)
   this.ui.roof=roofId(location.hash);this.ui.gelam=location.hash==='#gelam';this.ui.liner=location.hash==='#liner';this.ui.tide=location.hash==='#tide'
   this.ui.invite=this.invite?.name||''
   if(this.state==='title')this.ui.title(this.started||!!this.initial)
  })
  this.ui.roomContent=()=>this.net.panel(this.g)
  document.addEventListener('click',e=>{
   const b=(e.target as HTMLElement).closest<HTMLElement>('[data-action]')
   if(!b||b.hasAttribute('disabled'))return
   this.audio.unlock()
   if(!this.g.mix)this.audio.cue('click')
   b.blur()
   this.action(b.dataset.action!)
  })
  document.addEventListener('input',e=>{
   const a=e.target as HTMLInputElement
   if(!a.dataset.setting)return
   this.setting(a.dataset.setting,a)
  })
  el<HTMLInputElement>('import').addEventListener('change',async e=>{
   const a=e.target as HTMLInputElement,file=a.files?.[0]
   if(!file)return
   try{
    if(file.size>5_000_000)throw Error('存档过大')
    this.imported=readProfile(await file.text());this.dialog('importOK')
   }catch{this.dialog('importFail')}
   a.value=''
  })
  window.addEventListener('resize',()=>{
   this.city?.display.resize();this.syncTouch()
   if(this.state==='menu'&&this.ui.tab==='atlas')this.ui.map.draw(this.g,true,0)
  })
  document.addEventListener('visibilitychange',()=>{
   if(document.hidden){this.sleep();this.audio.ctx?.suspend().catch(()=>{})}
   else{this.last=performance.now();this.audio.ctx?.resume().catch(()=>{})}
  })
  window.addEventListener('blur',()=>{if(this.state==='play'&&performance.now()>this.pauseGuard)this.sleep()})
  window.addEventListener('pagehide',()=>this.persist())
  el('title').addEventListener('pointermove',e=>{
   if(e.pointerType==='mouse'&&this.state==='title')el('art').style.translate=((e.clientX/innerWidth-.5)*-12)+'px '+((e.clientY/innerHeight-.5)*-9)+'px'
  })
  el('city').addEventListener('webglcontextlost',e=>{e.preventDefault();this.persist();failure('显卡上下文已丢失。刷新页面可恢复上一次存档。')})
  this.syncTouch();this.switchState('title')
  requestAnimationFrame(this.frame)
  if(__DEV__){
   const app=this
   ;(window as any).lab={app,w:this.world,get c(){return app.city},get p(){return app.g.p},get traffic(){return app.g.traffic},get g(){return app.g},frames:()=>this.frames,
     start:(kind:string)=>this.start(kind),update:(dt:number)=>this.play(dt),warp:(x:number,z:number,yaw:number)=>{app.g.p.move({x,z,yaw,y:app.world.ground({x,z})});this.snap=true},
     act:(s:string)=>this.action(s),menu:(s:Tab)=>this.menu(s)}
   if(query.has('demo'))this.start(query.get('demo')||'story')
  }
 }
 syncTouch(){
  this.touch=this.prefs.touch||matchMedia('(pointer:coarse)').matches
  document.body.classList.toggle('touching',this.touch)
  show('controls',this.state==='play'&&this.touch&&!this.g.pins&&!this.g.cruise&&!this.g.mix&&!this.g.dispatch&&!this.g.matinee&&!this.g.pearl&&!this.g.swimRace&&!this.g.congkak&&!this.g.rally&&!this.g.concert&&!this.g.duel&&!this.g.bay&&!this.g.relay&&!this.g.roofs&&!this.g.tide&&!this.g.wild&&!this.g.chess&&!this.g.home&&!this.g.dragon)
 }
 private persist(){
  if(!this.started)return
  this.g.profile.hour=this.g.hour
  const ok=this.storage.save(this.g.profile)
  if(ok)this.hud.saved(this.g)
  else if(!this.mutedSave){
   this.mutedSave=true
   if(this.state==='play')this.dialog('noSave')
  }
  this.g.autoSave=false
 }
 private sleep(){
  this.controls.clear()
  if(this.state==='strip'&&this.strip)this.strip.race.paused=true
  if(this.state==='modal'&&this.modal==='east'&&this.g.east.service?.running){this.g.east.service.toggle();this.ui.modal('east')}
  this.persist()
  if(this.state==='play'){
   if(this.g.pins){
    if(!this.g.pins.over)this.g.pins.pause=true
    this.g.pinKeys=buttons()
    return
   }
   if(this.g.cruise||this.g.mix){this.dialog('quay');return}
   if(this.g.chess)return
   if(this.g.wild)this.g.wild.frozen=true
   else if(this.g.bay)this.g.bay.paused=true
   else this.menu('atlas')
  }
 }
 private switchState(next:State){
  if(this.audio.deck?.playing)this.audio.deck.stop()
  if(next!=='play'&&document.pointerLockElement===el('city'))document.exitPointerLock()
  this.controls.clear()
  const old=this.state;this.state=next
  if(old==='garage'&&next!=='garage')this.director?.leave()
  if(old==='strip'&&next!=='strip'){this.strip?.leave();this.snap=true}
  if(old==='outfit'&&next!=='outfit'){this.g.leaveFitting();this.snap=true}
  if(old==='cinema'&&next!=='cinema')this.snap=true
  if(next==='garage')this.net.hide()
  if(old==='photo'||old==='garage')this.snap=true
  show('title',next==='title'||!this.started&&next==='menu'||!this.started&&next==='modal')
  this.board.active(next==='play'&&!!this.g.concert)
  if(next!=='play'||!this.g.congkak)this.shells.hide()
  if(next!=='play')this.printer.finish(!this.g.matinee&&next==='modal'&&this.modal==='east'&&this.g.east.page==='premiere')
  if(next!=='play'||!this.g.pins)this.pinHud.hide()
  if(next!=='play'||!this.g.mix)this.mixer.hide()
  if(next!=='play'||!this.g.cruise)this.riverHud.hide()
  this.firefighter.active(next==='play'&&!!this.g.dispatch)
  if(next!=='play')this.g.dispatch?.cancelAim()
  this.films.active(next==='play'&&!!this.g.matinee)
  this.figures.active(next==='play'&&!!this.g.pearl)
  this.swimming.active(next==='play'&&!!this.g.swimRace)
  this.racketBoard.active(next==='play'&&!!this.g.rally)
  this.duelHUD.active(next==='play'&&!!this.g.duel)
  this.bayHUD.active(next==='play'&&!!this.g.bay)
  this.relayHUD.active(next==='play'&&!!this.g.relay)
  this.roofActive=!!this.g.roofs
  this.roofHUD.active(next==='play'&&this.roofActive)
  if(next!=='play'){this.decks.hide();this.raidBoard.hide()}
  if(next!=='play'||!this.g.cab)cabTalk(undefined,this.touch)
  if(next!=='play'||!this.g.chess)this.tea.close()
  if(next!=='play'||!this.g.home)this.house.hide()
  if(next!=='play'||!this.g.dragon)this.park.hide()
  if(next!=='play'||!this.g.trip?.aim)this.finder.hide()
  if(next!=='play'||!this.g.wild||this.wildlife.reading)this.wildlife.hide()
  const freeHUD=next==='play'&&!this.g.pins&&!this.g.cruise&&!this.g.mix&&!this.g.dispatch&&!this.g.matinee&&!this.g.pearl&&!this.g.swimRace&&!this.g.congkak&&!this.g.rally&&!this.g.concert&&!this.g.duel&&!this.g.bay&&!this.g.relay&&!this.g.roofs&&!this.g.tide&&!this.g.wild&&!this.g.chess&&!this.g.home&&!this.g.dragon
  show('loading',next==='loading');show('hud',freeHUD&&(this.prefs.hud||!!this.g.cab))
  show('controls',freeHUD&&this.touch);show('menu',next==='menu')
  show('modal',next==='modal');show('garage',next==='garage')
  show('outfit',next==='outfit')
  show('cinema',next==='cinema')
  show('strip',next==='strip')
  show('photo',next==='photo'&&!this.director?.hidden)
  el('city').style.cursor=next==='play'?'grab':next==='photo'||next==='garage'||next==='outfit'||next==='cinema'?'move':'auto'
  this.last=performance.now();this.tick=0
  if(next==='play'){this.frameCounter=0;this.startTime=performance.now()}
 }
 private async loading(step:number,text:string){
  el('loadfill').style.width=step+'%';el('loadProgress').textContent=text+'　'+step+'%'
  await waitPaint()
 }
 private quality(){
  if(!this.city)return
  const d=this.city.display
  this.autoQuality=this.prefs.quality===3?(this.touch?1:2):this.prefs.quality as Quality
  d.resize(this.autoQuality,1)
  this.lowFrames=this.highFrames=0
 }
 private async start(kind:string){
  if(this.state==='loading')return
  arrivalCard(kind,kind==='amber'&&this.ui.amber===5?'pins':this.ui.quay?.page,this.ui.island)
  this.switchState('loading')
  if(kind==='quay')this.audio.booth?.warm()
  try{
   await this.loading(12,'正在连接赤道电台')
   await document.fonts.ready
   if(!this.city){
    await this.loading(17,'打开城市灯光')
    this.city=await City.create(el<HTMLCanvasElement>('city'),this.world,(step,label)=>{
     el('loadfill').style.width=step+'%'
     el('loadProgress').textContent=label
    })
    this.director=new Director(this.city,this.ui)
   }
   this.quality()
   await this.loading(82,'校准灯光和路面反射')
   if(kind==='dash'&&this.dash){
    this.standalone=true
    this.strip??=new StripBoard(this.city,this.audio,()=>this.saveDrag())
    this.strip.start(this.ui,this.dash);this.strip.draw(0)
    await this.loading(97,'装入直线赛战书')
    this.switchState('strip');return
   }
   if(kind==='cinema'&&this.invite&&this.theatre.open(this.g,this.invite,this.invite)){
    this.filmFrom='title'
    this.theatre.draw(this.city,0);await this.loading(97,'装入战书')
    this.switchState('cinema');return
   }
   const p=this.g.profile
   p.story=kind==='story'&&!!this.g.chapter
   const hour=this.g.hour
   this.g=new Game(this.world,p,this.prefs)
   void recoverRoll(this.g)
   this.g.hour=hour
   this.ui.g=this.g
   this.rewind.clear();this.hud.reset(this.g);this.started=true
   this.net.connect()
   if(kind==='amber'){
    const where=Math.max(0,this.ui.amber)
    this.g.hour=where===6?18.831:where===0?18.493:20.204
    this.g.wet=.34
    this.g.visitAmber(where)
   }else if(kind==='quay'){
    const quay=this.ui.quay
    this.g.hour=quay?.page==='boat'?18.73:quay?.page==='walk'?19.278:22.146
    this.g.wet=.42
    this.g.visitQuay(quay?.page,quay?.take)
   }else if(kind==='ember'){
    this.g.visitStation(Math.max(0,this.ui.ember),true)
   }else if(kind==='katong'){
    this.g.visitEast(Math.max(0,this.ui.eastern),true)
   }else if(kind==='rooftops'&&this.ui.roof>=0){
    this.g.startJob('roofs',this.ui.roof)
   }else if(kind==='island'||kind==='beach'||kind==='cable'){
    const target=kind==='cable'?0:kind==='beach'?4:this.ui.island<0?3:this.ui.island
    this.g.hour=target===12?15.42:target===11?17.88:target===10?16.33:target===4?15.48:target===3?17.61:17.89;this.g.wet=.17
    if(target>=20){
     this.g.hour=[16.4,17.991,15.43,15.96,17.18][target-20]??16.4
     const ch=this.ui.rider
     this.g.skiLaunch(target-20,!!ch?.manual,ch)
    }else if(target>=10)this.g.launchWing(target-10,false)
    else this.g.goIsland(target)
   }else if(kind==='spiral'){
    this.g.hour=18.996;this.g.wet=.684;this.g.visitClub(-1);this.g.clubIntro=4.62
   }else if(kind==='dragon'){
    this.g.startJob('dragon')
   }else if(kind==='home'||kind==='studio'){
    this.g.startJob('home')
   }else if(kind==='chess'){
    this.g.startJob('chess',Math.max(0,this.ui.chess))
    if(this.ui.score)this.g.chess?.visit(this.ui.score)
   }else if(kind==='chase'){
    this.g.startJob('heat',Math.max(0,this.ui.chase))
   }else if(kind==='wild'){
    this.g.startJob('wild',Math.max(0,this.ui.wild))
   }else if(kind==='tide'){
    this.g.startJob('tide')
   }else if(kind==='liner'){
    this.g.arrive(landing)
   }else if(kind==='gelam'){
    this.g.arrive(gelamGate)
   }else if(kind==='nightcab'&&this.ui.cab>=0){
    this.g.startJob('cab',this.ui.cab)
   }else if(kind==='letter'&&this.letter){
    this.g.startJob('bay')
    this.g.job!.bay=new BayShow(this.letter)
   }else this.g.intro()
   this.g.save()
   const g=this.g
   if(__DEV__)performance.mark('city.render')
   if(g.wild)liveView(g,this.city)
   else this.city.draw(g.p,g.traffic,g.parked,g.state,.016,true,false,g)
   if(kind==='amber'&&this.ui.amber===5)g.startPins()
   if(__DEV__)performance.mark('city.ready')
   await this.loading(97,'准备出发')
   this.snap=true;this.switchState('play')
   this.process();this.persist()
   if(kind==='challenges')this.menu('jobs')
   this.pauseGuard=performance.now()+900
  }catch(e){this.switchState('title');failure(e)}
 }
 private menu(tab:Tab='atlas'){
  if(this.state==='loading')return
  if(this.state==='title')this.ui.fromTitle=true
  else if(this.state==='play'||this.state==='garage'||this.state==='photo')this.ui.fromTitle=false
  if(this.ui.fromTitle&&!['guide','options'].includes(tab))tab='options'
  this.switchState('menu');this.ui.drawTab(tab)
  if(tab==='jobs'&&(this.g.dispatch||this.g.byWatch))this.ui.jumpTo('16')
  if(tab==='jobs'&&!this.g.inRun&&this.g.inEast)this.ui.jumpTo('15')
  if(tab==='jobs'&&(this.g.chess||this.g.dragon||this.g.home))this.ui.jumpTo('12')
  if(tab==='jobs'&&this.g.roofs)this.ui.jumpTo('8')
  if(tab==='jobs'&&this.g.tide)this.ui.jumpTo('9')
  if(tab==='jobs'&&this.g.wild)this.ui.jumpTo('10')
  if(tab==='jobs'&&this.g.touring)this.ui.jumpTo('9')
  if(tab==='jobs'&&(this.g.wake||this.g.soar||this.g.cable||this.g.holiday))this.ui.jumpTo('14')
  if(tab==='jobs'&&(this.g.lab||this.g.atClub))this.ui.jumpTo('13')
 }
 private dialog(panel:Dialog){
  this.modal=panel
  this.switchState('modal')
  this.ui.modal(panel)
 }
 private resume(){
  if(this.state==='modal'&&this.modal==='choice')return
  if(this.state==='modal'&&this.modal==='retry'){this.g.setStory(false)}
  if(this.state==='menu'&&this.ui.fromTitle||!this.started){this.home();return}
  this.ui.fromTitle=false;this.g.pausedFor=null;this.modal=undefined;this.g.kitchen=null
  this.switchState('play')
 }
 private home(){
  this.persist()
  this.net.close()
  this.ui.title(this.started||!!this.initial)
  this.ui.fromTitle=false
  this.switchState('title')
 }
 private photo(scope=-1){
  if(!this.director)return
  this.director.open(this.g,scope);this.switchState('photo')
 }
 private saveDrag(){
  if(this.started)this.persist()
  else if(this.storage.save(this.g.profile))this.initial=this.g.profile
 }
 private garage(){
  if(!this.city||!this.director)return
  const g=this.g
  if(g.inRun||g.p.mode==='boat'||g.p.mode==='heli'){
   const msg='请在陆地上结束挑战或追逐后再进入车库'
   if(this.state==='menu')this.ui.info(msg);else g.notice(msg)
   return
  }
  this.panelBeforeGarage=this.state
  this.ui.setupCar();this.switchState('garage')
 }
 private radio(){
  do this.prefs.radio=(this.prefs.radio+1)%stationsFM.length
  while(!allowedBand(this.prefs.radio,this.g.profile))
  if(this.prefs.radio===mixFrequency)this.audio.booth?.restart()
  this.hud.radioChange(this.g);this.storage.setOptions(this.prefs);this.audio.cue('click')
 }
 private bayAction(id:string){
  const g=this.g,b=g.bay
  if(!b||this.state!=='play')return
  if(!b.editor&&id==='back'){
   g.stopJob();this.snap=true;this.resume();this.process();return
  }
  if(id==='photo'&&!b.editor&&this.city){still(this.city,g);return}
  this.bayHUD.press(b,id)
 }
 private filmAction(id:string){
  if(!this.city||this.state!=='cinema')return
  const g=this.g,r=this.theatre.action(id,this.city)
  if(g.autoSave){
   if(this.started)this.persist()
   else{if(this.storage.save(g.profile))this.initial=g.profile;g.autoSave=false}
  }
  if(r==='leave'){
   if(this.filmFrom==='title')this.ui.title(this.started||!!this.initial)
   else this.city.draw(g.p,g.traffic,g.parked,g.state,0,true,false,g)
   this.switchState(this.filmFrom)
  }else if(r==='race'&&!g.online){
   const a=this.theatre.lap
   if(!this.started||this.filmFrom==='title'){
    this.started=true;this.ui.fromTitle=false
    this.hud.reset(g);this.net.connect()
   }
   this.hud.clearDialogue();g.startJob('race',a.track,false,a)
   this.rewind.clear();this.resume();this.process();this.pauseGuard=performance.now()+900
  }
 }
 private eastAction(s:string){
  const g=this.g,e=g.east
  if(g.inRun||g.online)return
  if(s==='guide'||s==='menu'||s==='ride'||s==='album'||s==='pearl'||s==='pool'||s==='velo'||s==='court'){
   e.show(g,s,s==='court'&&e.page==='award'?e.id:0);this.process();return
  }
  if(/^(?:to|pin|find)\d+$/.test(s)){
   const id=Number(s.replace(/^(?:to|pin|find)/,''))
   if(s.startsWith('find')){
    if(!e.locate(g,id))return
   }else if(s.startsWith('pin')){
    const q=eastVisits[id]
    if(!q)return
    g.routeTo(q)
   }else if(!g.visitEast(id))return
   this.hud.clearDialogue();this.resume();this.process();return
  }
  if(this.modal!=='east')return
  if(s==='sheet'||s.startsWith('jpg')){
   if(e.page==='album'&&e.roll){
    const info=document.getElementById('dDownload')
    void printRoll(e.roll,s==='sheet'?-1:Number(s.slice(3))).catch(()=>false).then(ok=>{
     if(info)info.textContent=ok?'已生成 · 可在浏览器下载中查看。':'保存失败，试试点照片单独保存。'
    })
   }
   return
  }
  if(e.page==='film'||e.page==='premiere'){
   if(s==='hire68'&&g.hireBintang()){
    this.hud.clearDialogue();this.snap=true;this.resume();this.process();return
   }
   if(s==='film'){e.show(g,'film',e.id);this.process();return}
   if(/^result[0-2]$/.test(s)&&e.reels[Number(s.at(-1))]){
    e.show(g,'premiere',Number(s.at(-1)));this.process();return
   }
   if(/^(film[0-8]|record[3-8])$/.test(s)){
    const id=Number(s.at(-1))
    if(s.startsWith('record')&&this.printer.busy){
     const note=document.getElementById('printNote')
     if(note)note.textContent='正在检查上一段影片，请稍候。'
     return
    }
    g.startJob('picture',id)
    const a=g.matinee
    if(!a)return
    if(s.startsWith('record')){
     const ready=this.printer.begin(a,this.audio,msg=>{
      if(e.page!=='premiere'||e.id!==a.id)return
      e.receipt=msg
      const tip=document.getElementById('printNote')
      if(tip)tip.textContent=msg
     })
     if(!ready){
      g.stopJob();e.show(g,'premiere',a.id)
      e.receipt='此设备暂时无法编码。可以直接在这里回看。'
      this.process();return
     }
    }
    this.hud.clearDialogue();this.snap=true;this.resume();this.process();return
   }
  }
  if((e.page==='pearl'||e.page==='curtain')&&/^puppet[0-6]$/.test(s)){
   g.startJob('puppet',Number(s.slice(-1)))
   this.hud.clearDialogue();this.snap=true;this.resume();this.process();return
  }
  if((e.page==='pool'||e.page==='medal')&&/^splash[0-2]$/.test(s)){
   g.startJob('splash',Number(s.slice(-1)))
   this.hud.clearDialogue();this.snap=true;this.resume();this.process();return
  }
  if(e.page==='seeds'&&/^seeds[0-9]$/.test(s)){
   g.startJob('congkak',Number(s.slice(-1)))
   this.hud.clearDialogue();this.snap=true;this.resume();this.process();return
  }
  if(e.page==='seeds'&&(s==='west'||s==='east')){
   e.show(g,'seeds',s==='west'?0:1);this.process();return
  }
  if((e.page==='court'||e.page==='award')&&/^serve[0-5]$/.test(s)){
   g.startJob('shuttle',Number(s.slice(-1)))
   this.hud.clearDialogue();this.snap=true;this.resume();this.process();return
  }
  if(e.page==='velo'||e.page==='podium'){
   if(s.startsWith('kit')){
    const n=Number(s.slice(3))
    if(jerseys[n]){
     g.profile.rides.kit=n;g.save();this.ui.modal('east')
     this.audio.cue('click')
    }
    return
   }
   if(s==='tour'||s.startsWith('bike')){
    if(s==='tour')g.hireCycle()
    else g.startJob('cycle',Number(s.slice(4)))
    this.hud.clearDialogue();this.snap=true;this.resume();this.process();return
   }
  }
  if(e.page==='ride'){
   if(s.startsWith('dye')){
    const n=Number(s.slice(3))
    if(scooterPaint[n]!==undefined){g.profile.outing.paint=scooterPaint[n];g.save();this.ui.modal('east');this.process()}
    return
   }
   if(s==='rent'||s.startsWith('roll')){
    if(s==='rent')g.hireSidecar()
    else g.startJob('outing',Number(s.slice(4)))
    this.hud.clearDialogue();this.snap=true;this.resume();this.process();return
   }
  }
  if(e.page==='inlay'&&s!=='back'){
   if(e.tile(g,s)==='home'){
    this.hud.clearDialogue();this.snap=true;this.resume()
   }else this.ui.modal('east')
   this.process();return
  }
  const a=e.service
  if(s==='back'||s==='leave'){
   if(s==='back'&&a&&!a.finished){
    a.toggle();this.ui.modal('east');return
   }
   e.service=undefined
   this.resume();this.process();return
  }
  if(s.startsWith('hit')&&a){
   e.hit(g,Number(s.slice(3)));heatMeters(a);this.process();return
  }
  if(s==='eat')e.order(g)
  if(s==='begin')e.cook(g)
  if(s==='pause')a?.toggle()
  this.ui.modal('east');this.process()
 }
 private eastKey(k:string){
  const e=this.g.east,a=e.service
  if((e.page==='film'||e.page==='premiere')&&/^(Digit|Numpad)[1-3]$/.test(k)){this.eastAction('film'+(Number(k.at(-1))-1));return}
  if((e.page==='pearl'||e.page==='curtain')&&/^(Digit|Numpad)[1-7]$/.test(k)){this.eastAction('puppet'+(Number(k.at(-1))-1));return}
  if((e.page==='pool'||e.page==='medal')&&/^(Digit|Numpad)[1-3]$/.test(k)){this.eastAction('splash'+(Number(k.at(-1))-1));return}
  if(e.page==='seeds'&&/^(Digit|Numpad)[1-5]$/.test(k)){this.eastAction('seeds'+(5*e.id+Number(k.at(-1))-1));return}
  if(e.page==='court'&&/^(Digit|Numpad)[1-6]$/.test(k)){this.eastAction('serve'+(Number(k.at(-1))-1));return}
  if((e.page==='velo'||e.page==='podium')&&/^(Digit|Numpad)[1-3]$/.test(k)){this.eastAction('bike'+(Number(k.at(-1))-1));return}
  if(e.page==='ride'&&/^(Digit|Numpad)[1-3]$/.test(k)){this.eastAction('roll'+(Number(k.at(-1))-1));return}
  if(e.page==='inlay'&&e.inlay){
   const action=inlayKeys(e.inlay,k)
   if(action)this.eastAction(action)
   return
  }
  if(k==='Escape'){this.eastAction('back');return}
  if(a&&a.running){
   if(k==='Space'||k==='Enter'){this.eastAction('pause');return}
   const n=['ArrowLeft','ArrowDown','ArrowRight'].indexOf(k)
   const i=n>=0?n:/^(Digit|Numpad)[1-3]$/.test(k)?Number(k.at(-1))-1:['KeyJ','KeyK','KeyL'].indexOf(k)
   if(i>=0)this.eastAction('hit'+i)
   return
  }
  const b=Array.from(document.querySelectorAll<HTMLButtonElement>(a&&!a.finished?'.eePause button':'.eeDialog button:not(:disabled)'))
  const i=b.findIndex(q=>q===document.activeElement)
  if(k.startsWith('Arrow')&&b.length){
   const prev=k==='ArrowUp'||k==='ArrowLeft',shift=e.page==='menu'&&['ArrowUp','ArrowDown'].includes(k)&&i>0&&i<7?3:1
   const next=i<0?b.findIndex(q=>!q.classList.contains('eeClose')):(i+(prev?-shift:shift)+b.length)%b.length
   b[Math.max(0,next)].focus()
   this.audio.cue('click')
  }
  if(k==='Enter'||k==='Space'){
   if(i>=0)b[i].click()
   else if(a&&!a.finished)this.eastAction('pause')
   else if(e.page==='meal'||a?.finished)this.eastAction('begin')
   else if(e.page==='guide'||e.page==='album')this.eastAction('back')
   else if(e.page==='ride')this.eastAction('roll0')
   else if(e.page==='film'||e.page==='premiere')this.eastAction('film'+e.id)
   else if(e.page==='pearl'||e.page==='curtain')this.eastAction('puppet'+(e.page==='pearl'?0:e.id))
   else if(e.page==='pool'||e.page==='medal')this.eastAction('splash'+(e.page==='pool'?0:e.id))
   else if(e.page==='seeds')this.eastAction('seeds'+5*e.id)
   else if(e.page==='court')this.eastAction('serve'+e.id)
   else if(e.page==='award')this.eastAction('serve'+(e.id+(e.match?.pair?3:0)))
   else if(e.page==='velo')this.eastAction('bike0')
   else if(e.page==='podium')this.eastAction('bike'+e.id)
   else b.find(q=>!q.classList.contains('eeClose'))?.click()
  }
 }
 private riverHud=new RiverHUD()
 private mixer=new MixerHUD()
 private mixingIn=false
 private amberAction(raw:string){
  const g=this.g
  if(raw==='back'){this.resume();return}
  if(g.inRun||g.online)return
  if(raw==='guide'||raw==='lifts'){
   if(g.directoryOpen(-1,raw==='guide'))this.process()
   return
  }
  const go=/^go([0-9])$/.exec(raw)
  if(go){
   const i=Number(go[1])
   if(g.visitAmber(i)){
    this.hud.clearDialogue();this.snap=true
    this.resume();this.process()
   }
   return
  }
  if(this.modal!=='amber')return
  if(/^level[0-3]$/.test(raw)){
   if(g.takeAmberLift(Number(raw[5]))){
    this.snap=true;this.resume();this.process()
   }
   return
  }
  const i=g.directoryPlace
  if(g.directory!=='shop'||!g.amberDoor||pointAt(g.p)!==i)return
  if(raw==='game'&&i===5){
   if(!g.startPins())return
   this.rewind.clear();this.hud.clearDialogue()
  }else if(raw==='order'&&i===2){
   if(g.profile.money<6)return
   g.profile.money-=6;g.nourished=240;g.sound('grab');g.save()
   g.notice('青柠船面　−S$ 6','漫游驾驶氮气回充加快　·　4 分钟')
  }else if(i===3&&(raw==='lens6'||raw==='lens8')){
   if(g.visitAmber(Number(raw[4]))){
    this.snap=true;this.resume();this.process()
    if(this.city)this.city.draw(g.p,g.traffic,g.parked,g.state,.016,true,false,g)
    this.photo()
   }
   return
  }else if(i===4&&['morning','sunset','night'].includes(raw)){
   g.hour=raw==='morning'?6.75:raw==='sunset'?18+5/6:22.5
   g.sound('bell');g.notice('分秒钟表','双钟已经对时')
  }else if(i===7&&raw==='bus'||i===9&&raw==='taxi'){
   this.hud.clearDialogue();g.startJob(i===7?'bus':'taxi',0)
  }else return
  this.snap=true;this.resume();this.process()
 }
 private async quayAction(raw:string){
  const g=this.g,ui=this.ui
  if(g.online)return
  if(raw==='back'){this.resume();return}
  if(g.cruise){
   if(raw==='ashore'){g.disembark();this.snap=true;this.dialog('quay')}
   return
  }
  if(raw==='quit'&&g.mix){
   g.leaveBooth();this.dialog('quay');return
  }
  if(raw==='end'&&g.mix){g.mix.endBar();this.resume();return}
  if(g.mix)return
  if(raw==='walk'||raw==='mix'||raw==='boat'||raw==='prints'||raw==='take'){
   if(g.inRun)return
   g.quayPage=raw
   if(this.state==='modal'&&this.modal==='quay')ui.modal('quay')
   else this.dialog('quay')
   this.audio.booth?.warm()
   return
  }
  if(raw.startsWith('gate')){
   if(g.walkQuay(Number(raw.slice(4)))){this.hud.clearDialogue();this.resume();this.process()}
   return
  }
  if(this.state!=='modal'||this.modal!=='quay')return
  if(raw==='board'||raw==='free'){
   if(g.boarding(g.filmReel,raw==='free')){
    this.hud.clearDialogue();this.rewind.clear();this.snap=true;this.resume();this.process()
   }
   return
  }
  if(/^roll[01]$/.test(raw)){
   g.filmReel=Number(raw.slice(4));g.galleryCover=-1;g.showArchive=false
   ui.modal('quay');return
  }
  if(raw==='archive'){g.showArchive=!g.showArchive;ui.modal('quay');return}
  if(/^grade[0-3]$/.test(raw)){g.grade=Number(raw.slice(5));ui.modal('quay');return}
  if(/^cover[0-5]$/.test(raw)){
   g.galleryCover=g.filmReel*6+Number(raw.slice(5))
   ui.modal('quay');return
  }
  if(raw==='original'||raw==='card'||raw==='hang'){
   const note=document.getElementById('qLabStatus')
   if(!note||note.dataset.wait)return
   note.dataset.wait='1'
   note.textContent='正在冲印 …'
   try{
    if(raw==='hang'){
     await keepWindow(g);this.process()
     note.textContent='照片已挂在星海照相的橱窗里，点「去照相馆」可以走过去看。'
    }else{
     await (raw==='card'?printCard(g):printOne(g))
     note.textContent='已生成 PNG，查看浏览器的下载列表。'
    }
    this.audio.cue('snap')
   }catch{note.textContent='没有成功冲印，请再试一次。'}
   finally{delete note.dataset.wait}
   return
  }
  if(raw==='recall'){g.archived=!g.archived;ui.modal('quay');return}
  const take=currentCut(g)
  if(raw==='share'){void shareCut(take);return}
  if(raw==='wav'){void saveCut(take);return}
  if(raw==='retain'&&take){
   g.profile.booth.take=take
   this.audio.booth?.restart();this.persist()
   if(this.state==='modal'&&this.modal==='quay')ui.modal('quay')
   return
  }
  if(raw==='radio'&&g.profile.booth.take){
   this.prefs.radio=mixFrequency
   this.storage.setOptions(this.prefs)
   this.audio.booth?.restart()
   const exit=inHouse(g.p,20)||dist(g.p,tavern)<46
   if(exit)g.walkQuay(0)
   this.hud.radioChange(g);this.resume();this.process()
   g.notice('QUAY　96.2 FM','混音已上车　·　N 切换电台')
   return
  }
  if(raw==='requests'||raw==='studio'||raw==='listen'){
   if(this.mixingIn)return
   this.mixingIn=true
   const root=document.querySelector<HTMLElement>('.qBooth>section')
   if(root)root.classList.add('qWait')
   try{
    if(this.audio.ctx)await warmUp()
    if(this.state!=='modal'||this.modal!=='quay'||g!==this.g||root&&!root.isConnected)return
    if(g.perform(raw==='listen'?'replay':raw,take)){
     this.hud.clearDialogue();this.rewind.clear();this.resume();this.process()
    }
   }finally{this.mixingIn=false;root?.classList.remove('qWait')}
  }
 }
 private deskAction(id:string){
  const m=this.g.mix
  if(!m||this.state!=='play')return
  if(id==='pause'){this.dialog('quay');return}
  mixAction(m,id)
  this.mixer.show(m,this.audio.muted||!this.prefs.volume||!this.prefs.songs||!this.audio.ctx)
 }
 private action(a:string){
  if(this.state==='loading')return
  const [id,raw]=a.split('-'),n=Number(raw)
  const g=this.g,ui=this.ui,d=this.director
  if(g.online&&['job','race','reel','resumeStory','retryStage','replay','again','fare','eaves','stroll','ladder','undertow','watch','fieldbook'].includes(id)){
   ui.info('正在联机比赛，先按 L 进入车队页面退赛。');return
  }
  if(id==='net'){
   this.net.action(a.slice(4));this.roomAt=0
   if(a==='net-leave'&&g.online){g.stopJob();g.online=false}
   return
  }
  if(a==='story'||a==='free'||a==='challenges'||a==='letter'||a==='cinema'||a==='dash'||a==='nightcab'||a==='rooftops'||a==='gelam'||a==='liner'||a==='tide'||a==='wild'){this.start(a);return}
  if(id==='house'&&this.state==='play'&&g.home){
   if(this.house.control(raw,g)==='leave'){g.stopJob();this.snap=true;this.resume()}
   this.process();return
  }
  if(id==='park'&&this.state==='play'&&g.dragon){
   if(this.park.control(raw,g)==='leave'){g.stopJob();this.snap=true;this.resume()}
   this.process();return
  }
  if(id==='lens'&&this.state==='play'&&g.trip?.aim){
   if(raw==='menu'){this.menu('atlas');return}
   if(this.finder.act(g,raw)==='exit'){
    this.finder.hide();this.controls.clear();this.snap=true
    show('hud',this.prefs.hud);this.syncTouch()
   }
   this.process();return
  }
  if(id==='ck'&&this.state==='play'&&g.congkak){
   const a=g.congkak
   if(raw==='club'||raw==='leave'){
    g.stopJob();this.snap=true
    if(raw==='club')g.east.show(g,'seeds',a.venue)
    else this.resume()
   }else if(raw==='pause'){this.menu('jobs');return}
   else if(raw==='again'){g.reset();this.snap=true}
   else this.shells.act(a,raw)
   this.process();return
  }
  if(id==='pin'&&this.state==='play'&&g.pins){this.hotkey(raw);return}
  if(id==='am'){this.amberAction(raw);return}
  if(id==='qq'){void this.quayAction(raw);return}
  if(id==='mx'){this.deskAction(raw);return}
  if(id==='ee'){this.eastAction(raw);return}
  if(id==='fb'&&!g.online){
   if(raw==='back'){this.resume();return}
   if(raw==='station'){g.visitStation();this.resume();this.process();return}
   if(raw==='desk'){g.booth();this.process();return}
   if(this.state!=='modal'||this.modal!=='ember')return
   if(raw==='go'||raw==='retry'){
    this.hud.clearDialogue();g.startJob('fire',g.dispatchId);this.resume();this.process();return
   }
   deskPick(g,raw);ui.modal('ember')
   if(g.autoSave)this.persist()
   return
  }
  if(a==='amber'||a==='quay'||a==='ember'||a==='katong'||a==='island'){this.start(a);return}
  if(id==='sendtrace'){void sendTrace(raw);return}
  if(id==='personal'||id==='rematch'){
   const p=g.profile.wakes[n%4]
   const record=id==='rematch'?g.wake?.chase:readLine(n>=4?p?.manualTrace:p?.trace)
   if(!record||!g.skiLaunch(record.track,record.manual,record))return
   this.hud.clearDialogue();this.snap=true;this.resume();this.process();return
  }
  if(a==='waterclub'){
   if(g.online||g.inRun&&!g.wake)return
   g.open('wake');this.process();return
  }
  if(id==='wake'||id==='helm'||a==='beachclub'||a==='wakemore'){
   if(a==='beachclub'||a==='wakemore'){
    if(!g.beachClub())return
    if(a==='wakemore'){g.open('wake');this.process();return}
   }else if(!g.skiLaunch(n,id==='helm'))return
   this.hud.clearDialogue();this.snap=true;this.resume();this.process();return
  }
  if(id==='soar'||id==='solo'||id==='soarfree'||a==='wingExit'||a==='wingBack'||a==='wingBook'){
   if(a==='wingExit'||a==='wingBack'||a==='wingBook'){
    if(!g.landWing(a!=='wingBack'))return
    if(a==='wingBook'){g.open('island');this.process();return}
   }else if(!g.launchWing(n,id!=='soar',id==='soarfree'))return
   this.hud.clearDialogue();this.snap=true;this.resume();this.process();return
  }
  if(a==='guidebook'){
   if(g.inRun||g.online){ui.info('请在单人漫游时打开星沙手册。');return}
   g.open('island');this.process();return
  }
  if(id==='islego'||id==='snack'||id==='gondola'||id==='islepin'||a==='skipcable'||a==='retreat'){
   if(a==='skipcable'||a==='retreat')g.cableExit(a==='skipcable')
   else if(g.inRun||g.online)return
   else if(id==='islepin'){
    const b=mailboxes.find(v=>v.id===n)
    if(!b)return
    g.routeTo(b);g.notice('去盖章 · '+b.name,'走近红邮筒　·　按 E 盖章')
   }else if(id==='gondola'){if(!g.boardSky(n))return}
   else if(id==='snack'){if(!g.goSnack(n))return}
   else if(!g.goIsland(n))return
   this.hud.clearDialogue();this.resume();this.process();return
  }
  if(a==='spiral'){this.start(a);return}
  if(id==='club'||id==='clubdeck'||id==='drive'||id==='clubwalk'||id==='clubshop'||id==='clubdrive'||id==='clubmeal'||id==='clubfood'||id==='showcar'){
   if(g.online){ui.info('在单人漫游里开放活动和换车。');return}
   if(id==='drive'){
    this.hud.clearDialogue();g.startJob('spiral',n)
    this.resume();this.process();return
   }
   if(id==='club'&&raw==='assist'){
    g.clubAssist=!g.steeringHelp;this.audio.cue('click');this.dialog('spiral');return
   }
   if(id==='club'&&(raw==='lab'||raw==='times')){
    if(g.inRun){g.clubPage=raw;g.pausedFor='spiral';this.dialog('spiral')}
    else{g.openClub(raw);this.process()}
    return
   }
   if(g.inRun){ui.info('结束当前挑战后可以前往南湾环楼。');return}
   if(id==='club'&&(raw==='welcome'||raw==='show'||raw==='food'||raw==='party')){
    g.openClub(raw);this.process();return
   }
   if(id==='clubshop'){
    this.resume()
    this.garage();ui.changeModel(n)
    return
   }
   this.hud.clearDialogue()
   if(id==='clubmeal'){if(!g.tasteClub(n))return}
   else if(id==='clubdeck')g.visitClub(n,'lift')
   else if(id==='clubdrive')g.visitClub(n,'driving')
   else if(id==='clubwalk')g.visitClub(n)
   else if(id==='clubfood')g.goToStall(n)
   else if(id==='showcar'){
    g.clubFocus=n;g.visitClub(1,'display')
   }else if(raw==='visit')g.visitClub(-1)
   else if(raw==='partytime'){g.hour=20.22;g.visitClub(3)}
   else return
   this.resume();this.process();return
  }
  if(a==='studio'||a==='dragon'||a==='chase'||a==='chess'){this.start(a);return}
  if(id==='table'){
   if(g.online){ui.info('棋桌只在单人城市开放');return}
   this.hud.clearDialogue();g.startJob('chess',n);this.resume();this.process();return
  }
  if(id==='tea'&&this.state==='play'&&g.chess){
   if(this.tea.control(raw,g)==='leave'){g.stopJob();this.snap=true;this.resume()}
   this.process();return
  }
  if(id==='pursue'||a==='job-heat'){
   if(g.online){ui.info('追逐委托仅限单人游戏');return}
   this.hud.clearDialogue();g.startJob('heat',id==='pursue'?n:0)
   this.resume();this.process();return
  }
  if(a==='fieldprint'){contactSheet(g.profile.fieldbook,g.profile.callsign).catch(()=>ui.info('导出失败，请重试'));return}
  if(id==='fieldbook'){this.wildlife.inspect(g);return}
  if(id==='lens'&&this.wildlife.reading&&this.city){
   this.wildlife.leaf(g,this.city,raw);return
  }
  if(id==='watch'){
   this.hud.clearDialogue()
   if(!g.wild)g.startJob('wild',n)
   else g.fieldSite(n)
   this.resume();this.process();return
  }
  if(id==='lens'&&this.state==='play'&&this.city&&g.wild){
   if(this.wildlife.press(raw,g,this.city)==='walk'){g.stopJob();this.snap=true;this.resume()}
   this.process();return
  }
  if(id==='dispatch'){ui.jumpTo(raw);return}
  if(a==='listening'){ui.drawTab('collection');el('fieldMixer').scrollIntoView({block:'center'});return}
  if((a==='tuneIn'||a==='saveMaster')&&hasMaster(g)){
   if(!this.audio.turntable){
    const label=document.getElementById(this.state==='modal'?'endNeedle':'masterLabel')
    if(label)label.textContent='当前浏览器无法播放音频'
    return
   }
   if(a==='saveMaster'){void this.audio.turntable.save();return}
   this.prefs.radio=frequency;this.storage.setOptions(this.prefs)
   this.hud.radioChange(g);this.resume();return
  }
  if(['mixPlay','mixStop','mixSave','stem'].includes(id)){
   if(!this.audio.deck){ui.info('当前浏览器无法播放音频。');return}
   this.audio.deck.handle(id,n,g.profile.roofCards);return
  }
  if(a==='undertow'){
   this.hud.clearDialogue();g.startJob('tide');this.resume();this.process();return
  }
  if(a==='wharf'||a==='skipToRecord'){
   if(!g.inRun){
    this.hud.clearDialogue()
    g.guide?.cancel();g.deckPin=-1
    if(a==='wharf'||!g.touring)g.arrive(landing)
    if(a==='skipToRecord')g.lead()
    this.resume();this.process()
   }
   return
  }
  if(id==='eaves'&&rooftopRoutes[n]){
   this.hud.clearDialogue();g.startJob('roofs',n);this.resume();this.process();return
  }
  if(id==='stroll'||id==='ladder'&&stairs[n]){
   if(g.roofs)g.stopJob()
   if(g.inRun){ui.info('先结束挑战或摆脱追捕，再前往甘榜格南。');return}
   if(g.arrive(id==='stroll'?gelamGate:stairs[n])){this.hud.clearDialogue();this.resume();this.process()}
   return
  }
  if(id==='fare'){
   this.hud.clearDialogue();g.startJob('cab',n);this.resume();this.process();return
  }
  if(id==='ticket'&&g.result.receipt){
   cabPoster(g.result.receipt).catch(()=>{const b=document.querySelector('[data-action=ticket]');if(b)b.textContent='保存失败，请重试'})
   return
  }
  if(id==='farepick'&&this.state==='play'){
   g.chooseFare(n?1:0);this.process();return
  }
  if(id==='cabskip'&&this.state==='play'&&g.cab?.advance){g.use();this.process();return}
  if(id==='film'){this.filmAction(raw);return}
  if(id==='reel'&&this.city){
   if(this.theatre.open(g,raw==='last'?g.lastRun||0:raw==='invite'?this.invite||0:n,this.invite)){
    this.filmFrom=this.state;this.net.hide();this.switchState('cinema')
   }
   return
  }
  if(id==='bay'){this.bayAction(raw);return}
  if(id==='outfit'&&this.state==='outfit'&&this.city){
   if(raw==='back')this.resume()
   else this.outfit.action(raw,g,this.city)
   this.process();return
  }
  if(a==='tryOn'||a==='boutique'){
   if(g.tailor(a==='tryOn')){
    this.hud.clearDialogue()
    if(a==='boutique')this.resume()
    this.process()
   }else if(this.state==='menu')ui.info('结束挑战或追逐后再前往潮线洋服')
   else g.notice('结束挑战或追逐后再试衣')
   return
  }
  if(id==='lift'){
   if(g.ascend(n)){this.hud.clearDialogue();this.resume();this.process()}
   return
  }
  if(a==='descend'){g.descend();this.resume();this.process();return}
  if(id==='board'){
   if(g.board(n)){this.hud.clearDialogue();this.resume();this.process()}
   return
  }
  if(id==='alight'){g.alight();this.resume();this.process();return}
  if(a==='mute'){
   this.audio.muted=!this.audio.muted
   const b=el('topButtons').querySelector<HTMLElement>('[data-action="mute"]')!
   b.innerHTML=icon(this.audio.muted?'mute':'sound')
   if(this.state==='play')g.notice(this.audio.muted?'已静音':'声音已恢复')
   if(this.state==='menu')ui.info(this.audio.muted?'已静音':'声音已恢复')
   return
  }
  if(a==='full'){
   this.pauseGuard=performance.now()+1000
   const promise=document.fullscreenElement?document.exitFullscreen?.():document.documentElement.requestFullscreen?.()
   promise?.catch(()=>{g.notice('浏览器未允许全屏','可使用 F11')});return
  }
  if(a==='options'){this.menu('options');return}
  if(a==='resume'||a==='photoBack'){this.resume();return}
  if(a==='home'){this.home();return}
  if(id==='tab'){ui.drawTab(raw as Tab);return}
  if(a==='menu'||a==='atlas'){this.menu('atlas');return}
  if(a==='jobs'||a==='collection'){
   if(g.pausedFor==='retry')g.setStory(false)
   g.pausedFor=null;this.modal=undefined;this.menu(a);return
  }
  if(a==='garage'){this.garage();return}
  if(this.state==='garage'&&a==='pitTrial'&&this.city){
   this.standalone=false
   this.strip??=new StripBoard(this.city,this.audio,()=>this.saveDrag())
   this.strip.start(ui);this.switchState('strip');return
  }
  if(id==='strip'&&this.state==='strip'&&this.strip){
   const bind:Record<string,string>={angle:'KeyV',halt:'Tab',retry:'KeyR',exit:'Escape',poster:'KeyP',share:'KeyC'}
   this.hotkey(bind[raw]||'Digit'+(n+1));return
  }
  if(a==='garageBack'){
   g.pausedFor=null
   if(this.panelBeforeGarage==='menu')this.menu(ui.tab)
   else this.resume()
   return
  }
  if(id==='model'){ui.changeModel(n);return}
  if(this.state==='garage'&&['paint','bayTab','pitScene','pitFocus','neon','original','inspire','coat','rim','decal','accent'].includes(id)){
   ui.style(id,n);return
  }
  if(a==='pitShot'){d?.pitShot(g);this.audio.cue('snap');return}
  if(a==='tuneUp'||a==='tuneDown'){ui.tune=clamp(ui.tune+(a==='tuneUp'?1:-1),g.profile.tune[ui.car],3);ui.garage();return}
  if(a==='buy'){
   if(g.service(ui.car,ui.paint,ui.tune,ui.finish)){this.rewind.clear();this.resume();this.process()}
   return
  }
  if(a==='photo'){this.photo();return}
  if(d){
   if(a==='snap'||a==='stamp'){
    this.audio.cue('snap');d.capture(g,a==='snap')
    if(g.autoSave)this.persist()
    return
   }
   if(a==='focusView'){d.focus(g);return}
   if(a==='near'||a==='far'){d.zoom(a==='near'?-180:180);return}
   if(a==='filter'){d.filter=(d.filter+1)%filters.length;d.info();return}
    if(a==='iris'){d.aperture=(d.aperture+1)%4;d.info();return}
   if(a==='sky'){d.weather=(d.weather+1)%4;d.info();return}
  }
  if(a==='export'){
   g.profile.hour=g.hour
   const blob=new Blob([JSON.stringify(g.profile)],{type:'application/json'})
   const url=URL.createObjectURL(blob)
   const b=document.createElement('a');b.download='equator-run-save.json';b.href=url;b.click()
   setTimeout(()=>URL.revokeObjectURL(url),1200);ui.info('存档已导出');return
  }
  if(a==='import'){el('import').click();return}
  if(a==='loadOK'&&this.imported){
   this.initial=this.imported;this.storage.save(this.imported)
   this.g=new Game(this.world,this.imported,this.prefs);ui.g=this.g
   if(!allowedBand(this.prefs.radio,this.g.profile)){this.prefs.radio=1;this.storage.setOptions(this.prefs)}
   this.imported=undefined;this.home();return
  }
  if(a==='zoomIn'||a==='zoomOut'){ui.map.zoomBy(a==='zoomIn'?1.3:1/1.3);return}
  if(a==='center'){ui.map.focus(g.p);return}
  if(a==='fit'){ui.map.reset(g);ui.mapInfo();return}
  if(id==='filter'){ui.map.filter=raw;if(raw==='amber')ui.map.amberOverview();else if(raw==='quay')ui.map.quayOverview();else if(raw==='ember')ui.map.stationOverview();else if(raw==='katong')ui.map.katongOverview();else if(raw==='star')ui.map.islandOverview();else if(raw==='all')ui.map.reset(g);ui.mapInfo();return}
  if(a==='unpin'){g.routeTo(null);ui.map.selection=null;ui.mapInfo();return}
  if(a==='warp'&&g.waypoint){if(g.arrive(g.waypoint))this.resume();return}
  if(id==='travel'){if(g.travel(n))this.resume();return}
  if(id==='platform'||id==='east'||id==='west'){
   if(g.platform(n,id==='platform'?undefined:id==='east'?1:-1)){this.hud.clearDialogue();this.resume();this.process()}
   return
  }
  if(id==='street'){g.street();this.resume();this.process();return}
  if(id==='food'&&stalls[n]){
   if(g.inRun){ui.info('先结束当前挑战，再去逛夜市。');return}
   ui.drawTab('atlas');g.routeTo(stalls[n]);ui.map.filter='food';ui.map.focus(stalls[n])
   ui.map.selection=g.poi.find(a=>a.kind==='food'&&a.id===n)!;ui.mapInfo();return
  }
  if(g.kitchen&&g.pausedFor==='stall'){
   if(a==='meal'&&g.meal()){this.resume();this.process();return}
   if(a==='cook'&&g.kitchen.phase!=='cooking'){
    if(g.kitchen.phase==='result')g.kitchen=new Shift(g.kitchen.id,performance.now())
    g.kitchen.start();ui.modal('stall');return
   }
   if(id==='prep'&&g.kitchen.phase==='cooking'){
    const step=g.kitchen.press(n)
    this.audio.cue(step==='served'?'grab':step==='wrong'?'fail':'click')
    ui.order(g.kitchen);return
   }
  }
  if(a==='poster'){exportGallery(g.profile).catch(()=>ui.info('导出失败，请重试'));return}
  if(a==='gallery'){
   if(g.arrive(pier)){this.hud.clearDialogue();this.resume();this.process()}
   return
  }
  if(id==='shoot'&&views[n]){
   if(g.arrive(views[n])){this.hud.clearDialogue();this.resume();this.process()}
   return
  }
  if(id==='view'&&views[n]){
   if(g.inRun){ui.info('先结束当前挑战，再去拍摄明信片。');return}
   ui.drawTab('atlas');g.routeTo(views[n]);ui.map.filter='view';ui.map.focus(views[n])
   ui.map.selection=g.poi.find(a=>a.kind==='view'&&a.id===n)!;ui.mapInfo();return
  }
  if(id==='tape'){
   if(g.profile.found.includes(n)){el('tapeLine').textContent=tapeLines[n];el('tapeLine').scrollIntoView({block:'nearest'});this.audio.cue('grab')}
   else if(!g.inRun){ui.drawTab('atlas');g.routeTo(tapes[n]);ui.map.focus(tapes[n]);ui.map.selection=g.poi.find(a=>a.kind==='tape'&&a.id===n)!;ui.mapInfo()}
   else ui.info('先结束当前挑战，再追踪磁带。')
   return
  }
  if(a==='resumeStory'||a==='retryStage'||a==='stopStory'||a==='replayOK'){
   this.hud.clearDialogue()
   const retry=a==='retryStage'||a==='replayOK'
   if(a!=='resumeStory'||!g.stage)g.setStory(a!=='stopStory',retry)
   else {g.waypoint=null;g.navigate();g.pausedFor=null}
   this.modal=undefined;this.resume();this.process();return
  }
  if(a==='replay'){this.dialog('confirmReplay');return}
  if(id==='end'){g.chooseEnding(n);this.process();return}
  if(a==='again'){g.startJob(g.result.job as JobId,g.result.track,false,g.result.job==='race'?g.rematch:undefined);this.resume();return}
  if(id==='flight'){
   this.hud.clearDialogue();g.startJob('flight',n);this.resume();this.process();return
  }
  if(id==='hoop'){
   this.hud.clearDialogue();g.startJob('hoops',n);this.resume();this.process();return
  }
  if(id==='job'||id==='race'){
   this.hud.clearDialogue();g.startJob(id==='race'?'race':raw as JobId,id==='race'?n:0);this.resume();this.process();return
  }
  if(a==='stopJob'){g.stopJob();this.resume();return}
 }
 private setting(id:string,input:HTMLInputElement){
  const g=this.g,n=Number(input.value),o=this.prefs
  if(id==='cross'){g.mix?.move(n);return}
  if(id==='hour'){g.hour=n/60;el('setTime').textContent=clock(g.hour);g.save()}
  if(id==='photoHour'&&this.director){this.director.hour=n/60;el('photoTime').textContent=clock(n/60);return}
  if(id==='quality'){o.quality=n;this.quality()}
  if(id==='weather'){o.weather=n;if(n){g.rain=[0,0,.43,1][n];g.wet=n===1?.08:.88}}
  if(id==='volume'||id==='songs')o[id]=n/100
  if(id==='radio'&&allowedBand(n,g.profile))o.radio=n
  if(id==='autoTime'||id==='shake'||id==='hud'||id==='assist'||id==='touch')o[id]=input.checked
  this.syncTouch();this.storage.setOptions(o)
 }
 private drag(dx:number,dy:number){
  if(this.state==='play'&&this.g.cruise){
   const f=1.469/Math.max(292,Math.min(innerHeight,innerWidth))
   this.g.cruise.drag(dx*f,-dy*f);return
  }
  if(this.state==='play'&&this.g.matinee)return
  if(this.state==='play'&&this.g.clubIntro>0)this.g.clubIntro=0
  if(this.state==='play'&&this.g.trip?.aim){
   const scale=1.193/Math.max(316,Math.min(innerHeight,innerWidth))
   this.g.trip.nudge(dx*scale,-dy*scale);return
  }
  if(this.state==='play'&&this.g.home){this.house.drag(this.g.home,dx,dy);return}
  if(this.state==='play'&&this.g.wake){
   const a=this.g.wake
   a.angle+=dx*.0041;a.tilt=clamp(a.tilt+dy*.0032,-.183,1.184);a.orbit=2.772;return
  }
  if(this.state==='play'&&this.g.soar){
   const a=this.g.soar
   a.angle+=dx*.0041;a.tilt=clamp(a.tilt+dy*.0032,-.754,1.124);a.orbit=2.213;return
  }
  const seat=this.g.rail?.aboard?this.g.rail:this.g.ride
  if(this.state==='play'&&this.g.wild){this.wildlife.drag(this.g.wild,dx,dy);return}
  if(this.state==='play'&&seat){
   seat.look=clamp(seat.look+dx*.0037,-1.42,1.42)
   seat.tilt=clamp(seat.tilt+dy*.0029,-.63,.54)
  }else if(this.state==='play')this.city?.cam.orbit(dx,dy)
  if(this.state==='photo')this.director?.drag(dx,dy)
  if(this.state==='garage'){
   this.ui.yaw+=dx*.009;this.ui.pitch=clamp(this.ui.pitch+dy*.005,-.071,this.ui.location===0?.521:1.09)
  }
  if(this.state==='outfit')this.outfit.drag(dx,dy)
  if(this.state==='cinema')this.theatre.drag(dx,dy)
 }
 private readChessLink(){
  this.ui.amber=amberLink(location.hash)
  this.ui.quay=quayHash(location.hash)
  this.ui.ember=emberEntry(location.hash)
  this.ui.eastern=katongEntry(location.hash)
  this.ui.studio=location.hash==='#home'
  this.ui.rider=tideInvite(location.hash)
  const water=this.ui.rider?.track??waters(location.hash)
  this.ui.island=water<0?islandEntry(location.hash):20+water
  this.ui.spiral=location.hash==='#spiral'
  this.ui.dragon=location.hash==='#dragon'
  this.ui.score=decodeScore(location.hash)
  this.ui.chess=this.ui.score?0:chessID(location.hash)
 }
 private hotkey(k:string){
  this.audio.unlock()
  const g=this.g
  if(k==='F2'){this.perf=!this.perf;show('perf',this.perf);return}
  if(k==='KeyB'){this.action('full');return}
  if(this.state==='play'&&g.pins){
   const a=g.pins
   if(k==='KeyK'){this.action('mute');return}
   if(k==='KeyF'||(a.over&&k==='Escape')){
    g.leavePins();this.rewind.clear();this.snap=true;this.resume();this.process();return
   }
   if(a.over){
    if(k==='KeyR'||k==='Enter'||k==='Space'){
     g.replayPins();this.controls.clear();this.process()
    }
    return
   }
   if(k==='Escape'||k==='Tab'||(a.pause&&k==='Enter')){
    a.pause=!a.pause;this.controls.clear();g.pinKeys=buttons();return
   }
   if(a.pause)return
   if(k==='KeyV')a.view=1-a.view
   if(k==='KeyE'||k==='Enter')a.shoot()
   if(k==='KeyA'||k==='ArrowLeft')g.pinKeys.left=true
   if(k==='KeyD'||k==='ArrowRight')g.pinKeys.right=true
   if(k==='KeyX')g.pinKeys.bump=true
   if(k==='Space')g.pinKeys.pull=true
   return
  }
  if(this.state==='play'&&g.cruise){
   const a=g.cruise
   if(k==='Escape'||k==='Tab'){this.dialog('quay');return}
   if(k==='KeyK'){this.action('mute');return}
   if(k==='Space'||k==='KeyE'||k==='Enter')takePicture(this.city!,g)
   else if(k==='KeyH')a.clean=!a.clean
   else if(k==='KeyV')a.switchView()
   else if(k==='KeyU')a.toggle()
   else if(k==='KeyR'){a.reset();a.moveTo(a.clock,g.t)}
   else if(k==='KeyC')a.slow=!a.slow
   else if(k==='KeyQ'||k==='Equal'||k==='NumpadAdd')a.magnify(-5)
   else if(k==='KeyZ'||k==='Minus'||k==='NumpadSubtract')a.magnify(5)
   else if(k==='KeyX')a.guide()
   this.riverHud.show(a,this.touch)
   return
  }
  if(this.state==='play'&&g.mix){
   if(k==='KeyK'){this.action('mute');return}
   const id=mixKey(g.mix,k)
   if(id)this.deskAction(id)
   return
  }
  if(this.state==='play'&&g.dispatch){
   const a=g.dispatch
   if(k==='Escape'||k==='Tab'){this.menu('jobs');return}
   if(k==='KeyF'){g.stopJob();this.snap=true;this.resume();this.process();return}
   if(k==='KeyP'){this.photo();return}
   if(k==='KeyM'){this.menu('atlas');return}
   if(k==='KeyK'){this.action('mute');return}
   if(k==='KeyE'||k==='Enter')g.use()
   else if(k==='KeyR'){g.reset();this.snap=true}
   else if(k==='KeyU')a.togglePilot(g.p)
   else if(k==='KeyJ')a.toggleSiren(g.p)
   else if(k==='KeyV'){a.changeView();this.snap=true}
   else if(k==='KeyQ')a.seek()
   this.process();return
  }
  if(this.state==='play'&&g.congkak){
   const s=shellKey(g.congkak,k)
   if(s)this.action('ck-'+s)
   return
  }
  if(this.state==='play'&&g.matinee){
   const f=g.matinee
   if(k==='KeyF'||k==='Escape'&&f.recording){
    this.printer.finish(false)
    g.stopJob();this.snap=true
    g.east.show(g,f.replay?'premiere':'film',f.id)
    this.process();return
   }
   if(f.recording)return
   if(k==='Escape'||k==='Tab'){this.menu('jobs');return}
   if(k==='KeyP'){this.photo();return}
   if(k==='KeyR'){g.reset();this.snap=true;this.process()}
   else filmKey(f,k)
   return
  }
  if(this.state==='play'&&g.pearl){
   if(k==='Escape'||k==='Tab'){this.menu('jobs');return}
   if(k==='KeyF'){g.stopJob();this.snap=true;this.resume();this.process();return}
   if(k==='KeyP'){this.photo();return}
   if(k==='KeyR')g.reset()
   else pearlKey(g.pearl,k)
   return
  }
  if(this.state==='play'&&g.swimRace){
   if(k==='Escape'||k==='Tab'){this.menu('jobs');return}
   if(k==='KeyF'){g.stopJob();this.snap=true;this.resume();this.process();return}
   if(k==='KeyP'){this.photo();return}
   if(k==='KeyR')g.reset()
   else swimKey(g.swimRace,k)
   return
  }
  if(this.state==='play'&&g.rally){
   if(k==='Escape'||k==='Tab'){this.menu('jobs');return}
   if(k==='KeyF'){g.stopJob();this.snap=true;this.resume();this.process();return}
   if(k==='KeyP'){this.photo();return}
   if(k==='KeyR')g.reset()
   else if(rallyKey(g.rally,k,key=>this.controls.get(key)))this.audio.cue('click')
   return
  }
  if(this.state==='play'&&g.trip?.aim){
   if(k==='KeyK'){this.action('mute');return}
   const action=this.finder.key(k,g.trip)
   if(action)this.action('lens-'+action)
   return
  }
  if(this.wildlife.reading&&this.city){this.wildlife.leaf(g,this.city,k);return}
  if(this.state==='play'&&g.home){
   if(k==='KeyK'){this.action('mute');return}
   if(k==='Tab'||k==='KeyM'){this.menu(k==='Tab'?'jobs':'atlas');return}
   if(this.house.key(k,g)==='leave'){g.stopJob();this.snap=true;this.resume()}
   this.process();return
  }
  if(this.state==='play'&&g.dragon){
   if(k==='KeyK'){this.action('mute');return}
   if(k==='Tab'||k==='KeyM'){this.menu(k==='Tab'?'jobs':'atlas');return}
   if(this.park.key(k,g)==='leave'){g.stopJob();this.snap=true;this.resume()}
   this.process();return
  }
  if(this.state==='play'&&g.chess){
   if(k==='KeyK'){this.action('mute');return}
   if(k==='Tab'||k==='KeyM'){this.menu(k==='Tab'?'jobs':'atlas');return}
   if(this.tea.key(k,g)==='leave'){g.stopJob();this.snap=true;this.resume()}
   this.process();return
  }
  if(this.state==='play'&&g.wild&&this.city){
   if(k==='KeyK'){this.action('mute');return}
   if(k==='Tab'||k==='KeyM'){this.menu(k==='Tab'?'jobs':'atlas');return}
   if(this.wildlife.key(k,g,this.city)==='walk'){g.stopJob();this.snap=true;this.resume()}
   this.process();return
  }
  if(this.state==='strip'&&this.strip){
   if(k==='KeyK')this.action('mute')
   else if(this.strip.key(k,this.ui)){
    if(this.standalone)this.home()
    else{this.ui.garage();this.switchState('garage')}
   }
   return
  }
  if(this.state==='cinema'){
   if(k==='KeyK'){this.action('mute');return}
   const a=this.theatre.input(k)
   if(a)this.filmAction(a)
   return
  }
  if(this.state==='outfit'){
   const a=this.outfit.input(k)
   if(a)this.action('outfit-'+a)
   return
  }
  if(this.state==='play'&&g.bay){
   if(k==='KeyK'){this.action('mute');return}
   const id=bayKeys[k]
   if(id)this.bayAction(id)
   return
  }
  if(this.state==='play'&&g.relay){
   const r=g.relay
   if(k==='KeyE')r.request()
   if(k==='KeyJ'&&r.window>=0)g.sound(r.counter()?'pulse':'alert')
   if(k==='KeyX'||k==='KeyF')r.crouch()
   if(k==='Space')r.takeoff()
   if(k==='KeyV')r.view=(r.view+1)%3
   if(k==='KeyK')this.action('mute')
   if(k==='KeyP')this.photo()
   if(k==='KeyR')g.reset()
   if(k==='Escape'||k==='Tab')this.menu('jobs')
   return
  }
  if(this.state==='play'&&g.duel){
   const action=sparKeys[k]
   if(action)g.duel.request(action)
   if(k==='KeyR')g.reset()
   if(k==='Escape'||k==='Tab')this.menu('jobs')
   return
  }
  if(this.state==='play'&&g.concert){
   const lane=inputLane(k)
   if(lane>=0){
    g.tap(lane,(performance.now()-this.last)/1000+this.tick)
    this.process();return
   }
   if(k==='KeyR'){g.reset();return}
   if(k==='Escape'||k==='Tab')this.menu('jobs')
   return
  }
  // The pulser countermeasure shares K with the normal drive mute key.
  if(k==='KeyK'&&!(this.state==='play'&&(g.tide?.phase==='fight'||g.tide?.phase==='chase'))){this.action('mute');return}
  if(this.state==='title'){
   if(['ArrowUp','KeyW','ArrowDown','KeyS'].includes(k)){this.ui.selectTitle(this.ui.selected+(['ArrowUp','KeyW'].includes(k)?-1:1));this.audio.cue('click')}
   if(k==='Enter'||k==='Space')this.action((el('modes').children[this.ui.selected] as HTMLElement).dataset.action!)
   if(k==='KeyM')this.menu('guide')
   return
  }
  if(this.state==='menu'){
   if(k==='KeyL'&&!this.ui.fromTitle){if(this.ui.tab==='network')this.resume();else this.menu('network');return}
   if(k==='Escape'||k==='KeyM'&&this.ui.tab==='atlas'||k==='Tab'&&this.ui.tab==='jobs'){this.resume();return}
   if(k==='KeyM')this.menu('atlas')
   if(k==='Tab')this.menu('jobs')
   if(k==='KeyG'&&!this.ui.fromTitle)this.garage()
   if(k==='KeyP'&&!this.ui.fromTitle)this.photo()
   if(/^Digit[1-5]$/.test(k))this.menu((['atlas','jobs','collection','options','guide'] as Tab[])[Number(k.at(-1))-1])
   return
  }
  if(this.state==='garage'){
   if(k==='Escape'||k==='KeyG')this.action('garageBack')
   if(k==='Enter')this.action('buy')
   if(k==='KeyV')this.action('pitScene')
   if(k==='KeyP')this.action('pitShot')
   if(k==='KeyT')this.action('bayTab-'+(1-this.ui.garageTab))
   if(k==='KeyX')this.action('pitFocus')
   if(k==='KeyJ')this.action('pitTrial')
   return
  }
  if(this.state==='modal'){
   if(this.modal==='amber'){
    const cmd=directoryKey(g,k)
    if(cmd)this.amberAction(cmd)
    return
   }
   if(this.modal==='quay'){
    const action=quayKey(k)
    if(action)void this.quayAction(action)
    return
   }
   if(this.modal==='ember'){
    const cmd=deskKey(g,k)
    if(cmd){this.audio.cue('click');this.action('fb-'+cmd)}
    return
   }
   if(this.modal==='east'){this.eastKey(k);return}
   if(this.modal==='wake'||this.modal==='island'||this.modal==='spiral'||this.modal==='result'&&g.result.job==='spiral'){
    const buttons=Array.from(document.querySelectorAll<HTMLButtonElement>('.spCard button:not(:disabled),.ssBook button:not(:disabled)'))
    const i=buttons.findIndex(b=>b===document.activeElement)
    if(k.startsWith('Arrow')&&buttons.length){
     const n=i<0?0:(i+(k==='ArrowUp'||k==='ArrowLeft'?-1:1)+buttons.length)%buttons.length
     buttons[n].focus();this.audio.cue('click');return
    }
    if(k==='Enter'&&i>=0){buttons[i].click();return}
   }
   if(this.modal==='stall'){
    if(k==='Escape')this.resume()
    else if(k==='Enter')this.action('cook')
    else if(/^(Digit|Numpad)[1-4]$/.test(k))this.action('prep-'+(Number(k.at(-1))-1))
    return
   }
   if(this.modal==='choice'){
    if(k==='Digit1'||k==='Digit2')this.action('end-'+(k==='Digit1'?0:1))
    return
   }
   if(k==='Escape'||k==='Enter'){
    if(this.modal==='confirmReplay'){this.menu('jobs');return}
    if(this.modal?.startsWith('import')){this.menu('options');return}
    if(k==='Enter'&&this.modal==='retry'){this.action('retryStage');return}
    this.resume()
   }
   return
  }
  if(this.state==='photo'&&this.director){
   const d=this.director
   if(k==='KeyP'||k==='Escape')this.resume()
   if(d.scope>=0&&(k==='KeyW'||k==='KeyS'))d.zoom(k==='KeyW'?-180:180)
   if(k==='KeyH'){d.hidden=!d.hidden;show('photo',!d.hidden)}
   if(k==='Enter'||k==='Space')this.action(k==='Space'&&d.viewId>=0?'stamp':'snap')
   if(k==='KeyT')d.focus(g)
   if(k==='KeyV')this.action('filter')
    if(k==='KeyF'&&d.scope<0)this.action('iris')
   return
  }
  if(this.state!=='play'||!this.city)return
  const c=this.city
  if(g.clubIntro>0){g.clubIntro=0;this.snap=true}
  if(this.decks.key(k))return
  if(this.raidBoard.key(k,g,c))return
  if(g.tide&&!['Escape','Tab','KeyM','KeyL'].includes(k)&&g.tide.key(g.p,k))return
  if(k==='KeyU'&&g.touring){g.lead();return}
  if(g.roofs?.free){
   const map=this.roofHUD.atlas
   if(k==='KeyT'||map.large&&k==='Escape'){map.toggle();return}
   if(/^(Digit|Numpad)[1-8]$/.test(k)){
    g.roofs.select(Number(k.at(-1))-1)
    if(map.large)map.toggle()
    return
   }
  }
  if(k==='KeyL'){this.menu('network');return}
  if(k==='KeyY'&&g.p.mode==='foot'&&!g.rail?.aboard&&!g.ride){
   if(document.pointerLockElement){document.exitPointerLock();return}
   try{
    Promise.resolve(el('city').requestPointerLock()).catch(()=>g.notice('可拖动鼠标环视','浏览器未开启鼠标锁定'))
   }catch{g.notice('拖动鼠标环视')}
   return
  }
  if(k==='Escape'||k==='KeyM'){this.menu('atlas');return}
  if(k==='Tab'){this.menu('jobs');return}
  if(g.cab?.choosing&&(k==='Digit1'||k==='Digit2'||k==='Numpad1'||k==='Numpad2')){
   g.chooseFare(k.endsWith('2')?1:0);return
  }
  if(k==='KeyP'){this.photo();return}
  if(k==='KeyI'){this.action('tryOn');return}
  if(k==='KeyG'){this.garage();return}
  if(k==='KeyF')g.toggleVehicle()
  if(k==='KeyX'&&g.roofs)g.roofs.crouch()
  else if(k==='KeyX'&&g.rail)g.waitForTrain()
  else if(k==='KeyX'&&!g.roofs&&!g.ride&&!g.soar&&!g.cable&&!g.basketball&&g.p.mode==='foot'&&!g.p.air)g.p.crouch=!g.p.crouch
  if(k==='KeyJ'&&!g.wake&&!g.soar&&!g.canWave)g.pulse()
  if(k==='KeyE'&&g.p.mode!=='heli'){
   this.controls.usingObject=!!this.controls.get('KeyE')&&g.p.mode==='foot'&&!!(g.chase?.onFoot||g.interact)
   g.use()
  }
  if(k==='KeyR'){
   if(g.chase?.track)this.hud.clearDialogue()
   g.reset()
  }
  if(k==='KeyH'||k==='KeyJ'&&g.canWave){
   if(!g.greet()&&g.p.mode!=='foot')g.honk()
   this.net.wave()
  }
  if(k==='KeyN')this.radio()
  if(k==='KeyV'){
   if(g.wake){
    const a=g.wake
    a.orbit=0;a.view=(a.view+1)%3
    g.notice(['跟车视角','头盔视角','贴浪跟拍'][a.view],'拖动环视');return
   }
   if(g.soar){
    const a=g.soar
    a.orbit=0;a.view=(a.view+1)%3
    g.notice(['跟随伞翼','头盔视角','空中跟拍'][a.view],'拖动环视');return
   }
   if(g.cable){
    g.cable.view=(g.cable.view+1)%3;c.cam.lookTime=0
    g.notice(['跟随车厢','靠窗座 · 拖动环视','海峡远景'][g.cable.view]);return
   }
   if(g.rail?.aboard){
    const a=g.rail
    a.view=(a.view+1)%railViews.length;a.look=a.tilt=0
    g.notice(railViews[a.view]+'视角');return
   }
   if(g.flight){
    g.flight.firstPerson=!g.flight.firstPerson
    g.notice(g.flight.firstPerson?'头盔视角':'跟随视角');return
   }
   if(g.ride){
    const ride=g.ride
    ride.view=(ride.view+1)%3;ride.look=0;ride.tilt=0
    g.notice(['上层前排','上层侧窗','车外视角'][ride.view]);return
   }
   if(g.p.mode==='foot'){
    c.cam.walkView=(c.cam.walkView+1)%3
    if(c.cam.walkView===2)c.cam.pitch=.018
    else c.cam.pitch=clamp(c.cam.pitch,-.361,.652)
    g.notice(['肩后视角','远景视角','第一人称'][c.cam.walkView],c.cam.walkView===2?(this.touch?'滑动环视':'拖动环视 · Y 锁定鼠标'):'')
    return
   }
   if(g.p.sidecar){
    const passenger=c.cam.view===2&&!g.p.chairView
    c.cam.view=passenger?2:(c.cam.view+1)%3
    g.p.chairView=passenger
    c.cam.lookTime=0;c.cam.yaw=g.p.yaw;c.cam.pitch=.149
    g.notice(passenger?'边斗视角 · 拖动环视':['跟随视角','远景视角','车把视角 · 拖动环视'][c.cam.view])
    return
   }
   if(g.cab&&c.cam.view===2){
    g.cab.wideView=!g.cab.wideView
    if(g.cab.wideView){g.notice('车厢视角','前排双人镜头');return}
   }
   c.cam.view=(c.cam.view+1)%(g.p.mode==='car'||g.p.mode==='boat'?3:2)
   c.cam.lookTime=0;g.notice([g.lab&&!g.lab.race?'泊车跟随':'跟随视角',g.lab&&!g.lab.race?'上方视角':'远景视角',g.p.bike?'头盔视角':'驾驶视角'][c.cam.view])
  }
  if(k==='KeyZ'&&g.inRun)g.notice('此时不能回溯','挑战和追逐期间暂停回溯')
  if(k==='Space'&&!g.soar&&!g.roofs&&!g.flight&&!g.ride&&!g.cable&&!g.rail?.aboard&&!g.basketball&&g.p.mode==='foot'&&!g.p.air)g.sound('jump')
  this.process()
 }
 private process(){
  const g=this.g
  if(g.chess?.changed)g.saveTable()
  for(const e of g.events){
   if(e.scope!==undefined)this.photo(e.scope)
   if(e.sound)this.audio.cue(e.sound)
   if(e.raid)this.audio.raid(e.raid)
   if(e.dispatch)this.audio.turnout(e.dispatch)
   if(e.foley)this.audio.foley(e.foley)
   if(e.drum)this.audio.drum(e.drum)
   if(e.splash)this.audio.pool(e.splash)
   if(e.seed)this.audio.cowrie(e.seed)
   if(e.volley)this.audio.volley(e.volley)
   if(e.sample!==undefined)void this.audio.deck?.play([e.sample],true)
   if(e.snap){this.snap=true;this.rewind.clear()}
   if(e.panel){
    if(e.panel==='garage')this.garage()
    else if(e.panel==='outfit'){this.outfit.open(g);this.switchState('outfit')}
    else this.dialog(e.panel)
   }
   if(e.sound==='bump'&&this.city&&this.prefs.shake)this.city.cam.shake=.25*g.damage
   this.hud.event(g,e)
  }
  g.events.length=0
  if(g.autoSave)this.persist()
 }
 private play(dt:number){
  const city=this.city!,g=this.g,p=g.p
  if((this.decks.open||this.raidBoard.open)&&!g.online)return
  if(g.pins){
   this.tick=0
   if(document.pointerLockElement)document.exitPointerLock()
   this.controls.pinInput(g)
   g.update(neutral(),dt);g.pinKeys=buttons()
   this.process()
   city.draw(p,g.traffic,g.parked,g.state,dt,this.snap,false,g)
   this.pinHud.show(g)
   this.frames++;this.snap=false;return
  }
  if(g.cruise){
   this.tick=0
   if(document.pointerLockElement)document.exitPointerLock()
   this.controls.aimCruise(g,dt)
   g.update(neutral(),dt)
   this.process()
   if(!g.cruise||this.state!=='play')return
   renderRoll(city,g,dt)
   this.riverHud.show(g.cruise,this.touch)
   this.frames++;this.snap=false;return
  }
  if(g.mix){
   this.tick=0
   if(document.pointerLockElement)document.exitPointerLock()
   dt=this.audio.booth?.interval(g,dt)??dt
   g.update(neutral(),dt)
   this.process()
   if(!g.mix||this.state!=='play')return
   const light=g.state
   light.rain=light.flash=light.damage=0
   city.draw(p,g.traffic,g.parked,light,dt,this.snap,false,g)
   this.mixer.show(g.mix,this.audio.muted||!this.prefs.volume||!this.prefs.songs||!this.audio.ctx)
   this.frames++;this.snap=false;return
  }
  if(g.matinee?.recording){
   const advance=this.printer.step(g.matinee)
   if(advance===0){if(g.matinee.first)this.films.show(g.matinee,this.touch);return}
   if(advance){dt=advance;this.tick=1e-8}
  }
  const active=this.rewind.apply(g,!g.dispatch&&!g.matinee&&!g.pearl&&!g.swimRace&&!g.congkak&&!!this.controls.get('KeyZ'),dt)
  if(!active){
   const input=this.controls.input(g,city,dt)
   const r=g.roofs
   const practice=r&&this.prefs.assist&&!g.profile.roofBest[r.track-1]&&!input.boost&&input.gas>.12
   this.tick+=dt*(practice?r.practiceRate(p):1)
   let n=0
   if(this.tick>=1/90)this.controls.consume()
   while(this.tick>=1/90&&n++<10){
    g.update(input,1/90);input.jump=false;this.tick-=1/90
    if(g.pausedFor)break
   }
  }else{
   city.cam.lookTime=0
   this.tick=0
  }
  this.process()
  if(this.state!=='play')return
  if(!!g.roofs!==this.roofActive){
   this.roofActive=!!g.roofs;this.roofHUD.active(this.roofActive)
   if(!this.roofActive){show('hud',this.prefs.hud);this.syncTouch()}
  }
  if(document.pointerLockElement&&p.mode!=='foot')document.exitPointerLock()
  if(g.matinee){
   if(document.pointerLockElement)document.exitPointerLock()
   show('controls',false);show('hud',false)
   const f=g.matinee,light=g.state
   light.hour=f.film.hour;light.rain=light.damage=light.flash=0
   light.wet=f.film.wet;light.boost=0
   light.time=57+f.elapsed
   city.draw(p,g.traffic,g.parked,light,dt,this.snap,false,g)
   this.snap=false;this.films.show(f,this.touch)
   this.printer.frame(f);this.frames++;return
  }
  if(g.congkak){
   if(document.pointerLockElement)document.exitPointerLock()
   show('controls',false);show('hud',false)
   const light=g.state
   light.wet=.15;light.flash=0
   city.draw(p,g.traffic,g.parked,light,dt,this.snap,false,g)
   this.snap=false
   this.shells.show(g.congkak,city.cowries!)
   this.frames++;return
  }
  if(g.trip?.aim){
   if(!this.finder.open)this.controls.clear()
   show('hud',false);show('controls',false)
   this.finder.draw(g,city,this.touch,dt)
   this.frames++;return
  }
  if(this.finder.open){this.finder.hide();show('hud',this.prefs.hud);this.syncTouch();this.snap=true}
  if(g.home){
   if(document.pointerLockElement)document.exitPointerLock()
   show('controls',false);show('hud',false)
   if(g.home.radioDirty){this.storage.setOptions(this.prefs);g.home.radioDirty=false}
   if(g.home.meow){this.audio.kitten(g.home.meow);g.home.meow=0}
   this.house.draw(g,city,dt,this.touch)
   this.frames++;return
  }
  if(g.dragon){
   if(document.pointerLockElement)document.exitPointerLock()
   show('controls',false);show('hud',false)
   if(g.dragon.sound){this.audio.rainbow(g.dragon.sound);g.dragon.sound=0}
   this.park.draw(g,city,dt)
   this.frames++
   return
  }
  if(g.chess){
   if(document.pointerLockElement)document.exitPointerLock()
   show('controls',false);show('hud',false)
   this.tea.draw(g,city,dt)
   this.frames++
   return
  }
  if(g.wild){
   if(document.pointerLockElement)document.exitPointerLock()
   show('controls',false);show('hud',false)
   this.wildlife.draw(g,city,dt,this.touch)
   this.frames++
   return
  }
  const light=g.state
  const pilot=g.tide?.pilot||g.guide
  if(pilot?.active&&city.cam.lookTime<=0){
   const q=pilot.next
   city.cam.yaw=turn(city.cam.yaw,heading(p,q),7.12,dt)
   const angle=(q.y-p.y)/max(2.41,Math.hypot(q.x-p.x,q.z-p.z))
   city.cam.pitch=decay(city.cam.pitch,.137-clamp(angle,-.415,.417)*.548,5.3,dt)
  }
  if(g.roofs&&!g.roofs.free){
   light.hour=[0,18.53,18.768,19.116][g.roofs.track]+g.roofs.elapsed*.0014
   light.rain=0;light.wet=.686;light.flash=0
  }
  if(g.concert){light.hour=19.92;light.rain=0;light.wet=.65;light.flash=0}
  if(g.duel){light.hour=18.805;light.rain=0;light.wet=.23;light.flash=0}
  if(g.bay){light.hour=21.33;light.rain=0;light.wet=.87;light.flash=0}
  if(g.relay){
   const r=g.relay
   light.hour=18.832+Math.max(0,r.t)*.0028
   light.rain=0;light.wet=.69;light.flash=0;light.damage=r.shake
   light.boost=r.focusing?.19:0
  }
  if(g.tide){
   const r=g.tide
   light.hour=r.hour;light.wet=.698;light.rain=0;light.flash=0
   light.alert=r.phase==='fight'&&r.fight?.danger||r.chase?.lock?1:0
   light.damage=r.hit
   if(r.phase==='chase'&&r.chase?.flash)light.flash=r.chase.flash*.28
  }
  if(active){light.filter=2;light.boost=.47}
  this.net.draw(city.display,dt)
  city.people.friends=this.net.walkers
  this.ui.map.remote=this.net.remote
  this.decks.before(g,city,this.prefs.hud)
  city.draw(p,g.traffic,g.parked,light,dt,this.snap,false,g);this.snap=false
  this.raidBoard.update(g,city,this.touch)
  if(g.tide){
   show('hud',false);show('controls',false)
  }else if(g.roofs){
   this.roofHUD.update(g,city,this.touch)
   show('hud',false);show('controls',false)
  }else if(g.relay){
   this.relayHUD.update(g.relay,this.touch)
   show('hud',false);show('controls',false)
  }else if(g.bay){
   this.bayHUD.update(g.bay)
   show('hud',false);show('controls',false)
  }else if(g.dispatch){
   this.firefighter.update(g,city.display.camera,this.ui.map,this.touch)
   show('hud',false);show('controls',false)
  }else if(g.pearl){
   this.figures.show(g.pearl,this.touch,city.display.camera)
   show('hud',false);show('controls',false)
  }else if(g.swimRace){
   this.swimming.show(g.swimRace,this.touch)
   show('hud',false);show('controls',false)
  }else if(g.rally){
   this.racketBoard.show(g.rally,this.touch)
   show('hud',false);show('controls',false)
  }else if(g.duel){
   this.duelHUD.update(g.duel)
   show('hud',false);show('controls',false)
  }else if(g.concert){
   this.board.active(true);this.board.draw(g.concert)
   show('hud',false);show('controls',false)
  }else if(this.prefs.hud||g.cab)this.hud.update(g,city,this.touch)
  if(this.state==='play'&&g.cab)cabTalk(g.cab,this.touch)
  if(active){show('timer',true);html('timer','◀◀　回溯 '+this.rewind.seconds.toFixed(1)+' s')}
  const touchMode=g.wake?'wake'+[g.wake.go,g.wake.manual,g.wake.finished,g.wake.free].join():g.soar?'wing'+[g.soar.pilot,g.soar.go,g.soar.free,g.soar.finished].join():g.cable?'cable':g.rail?'rail'+[g.rail.aboard,g.rail.waiting,g.rail.request].join():g.flight?(g.flight.opened?'chute':'flight'):p.deck|| (g.ride?(g.ride.canExit?'alight':g.ride.requested?'cancel':'ride'):p.bus?'bus':p.bike?'bike':g.basketball?'hoops':g.stealth?'yard':g.job?.rescue?'rescue':p.mode)
  const currentMode=touchMode+(g.cycle?'race':p.bicycle?'velo':'')+(g.trip?'trip'+g.trip.auto:'')+(g.lab?'lab'+g.lab.id:'')+(g.canWave?'-wave':g.heat?'-chase':'')
  if(!g.roofs&&this.lastMode!==currentMode){this.lastMode=currentMode;this.ui.touch(p.mode,!!g.stealth,!!g.basketball,!!g.job?.rescue)}
  this.frames++
 }
 private stats(now:number){
  const seconds=(now-this.startTime)/1000
  if(seconds<1.36)return
  this.fps=this.frameCounter/seconds;this.frameCounter=0;this.startTime=now
  const c=this.city
  if(!c||this.state!=='play')return
  const d=c.display
  if(this.perf)el('perf').textContent=round(this.fps)+' FPS · '+d.width+'×'+d.height+' · Q'+d.quality+' · '+round(d.metrics.tris/1000)+'k △ · '+d.metrics.draws+' calls'
  if(this.prefs.quality!==3||this.g.matinee?.recording)return
  this.lowFrames=this.fps<34?this.lowFrames+(this.fps<22?3:this.fps<29?2:1):0;this.highFrames=this.fps>56?this.highFrames+1:0
  if(this.lowFrames>=3){
   if(d.quality===2)d.resize(1,this.fps<22?.76:this.fps<26?.83:.93,undefined,true)
   else if(d.scale>.687)d.resize(d.quality,max(.68,d.scale-.1),undefined,true)
   else if(d.quality>0&&this.fps<28)d.resize(0,.94,undefined,true)
   this.lowFrames=0
  }
  if(this.highFrames>=9){
   if(d.scale<.98)d.resize(d.quality,min(1,d.scale+.08),undefined,true)
   else if(d.quality<2&&!this.touch)d.resize((d.quality+1) as Quality,.88,undefined,true)
   this.highFrames=0
  }
 }
 private frame=(now:number)=>{
  const dt=clamp((now-this.last)/1000,0,this.g.mix?.36:.092);this.last=now
  this.controls.pollPad(this.state==='play',!!this.g.concert,!!this.g.duel,this.g.tide?.phase,!!this.g.wild,!!this.g.chess||!!this.g.congkak||!!this.g.dragon||!!this.g.home,!!this.g.rally,!!this.g.swimRace,!!this.g.pearl,!!this.g.matinee,!!this.g.dispatch,!!this.g.mix,!!this.g.cruise,!!this.g.pins)
  if(this.started&&this.state!=='title'&&this.state!=='loading'){
   this.net.update(this.g,now,this.state==='play',()=>{
    this.hud.clearDialogue();this.ui.fromTitle=false;this.modal=undefined;this.switchState('play')
   })
   if(this.state==='menu'&&this.ui.tab==='network'&&now>this.roomAt){
    const cards=el('cards')
    if(!cards.matches(':has(:active)')&&document.activeElement?.id!=='invite'){
     const scroll=cards.scrollTop
     html('cards',this.net.panel(this.g));cards.scrollTop=scroll
    }
    this.roomAt=now+390
   }
  }
  if(this.state==='play'){
   this.play(dt);this.frameCounter++;this.stats(now)
  }else if(this.state==='modal'&&this.modal==='east'&&this.g.east.service?.running){
   if(document.hidden){
    this.g.east.service.toggle();this.ui.modal('east')
   }else if(this.g.east.update(this.g,dt))this.ui.modal('east')
   else heatMeters(this.g.east.service)
   this.process()
  }else if(this.state==='modal'&&this.modal==='stall'&&this.g.kitchen?.phase==='cooking'&&!document.hidden){
   if(this.g.runShift(dt)){this.ui.modal('stall');this.process()}
   else this.ui.order(this.g.kitchen)
  }else if(this.state==='menu'&&this.ui.tab==='atlas'&&now-this.lastMap>32){
   this.ui.map.draw(this.g,true,0);this.lastMap=now
  }else if(this.state==='strip'&&this.strip){
   if(!document.hidden)this.strip.draw(dt)
  }else if(this.state==='garage'&&this.director){
   this.ui.yaw+=dt*(this.controls.get('ArrowRight')-this.controls.get('ArrowLeft'))*1.62
   this.ui.pitch=clamp(this.ui.pitch+dt*(this.controls.get('ArrowUp')-this.controls.get('ArrowDown'))*.76,-.071,this.ui.location===0?.521:1.09)
   this.director.garage(this.g,dt)
  }else if(this.state==='cinema'&&this.city){
   if(!document.hidden)this.theatre.draw(this.city,dt)
  }else if(this.state==='outfit'&&this.city){
   const k=this.controls
   this.outfit.draw(this.g,this.city,dt,k.get('KeyD')+k.get('ArrowRight')-k.get('KeyA')-k.get('ArrowLeft'))
  }else if(this.state==='photo'&&this.director){
   const d=this.director
   d.lookY=clamp(d.lookY+dt*(this.controls.get('KeyE')-this.controls.get('KeyQ'))*6,-2,71)
   d.angle+=dt*(d.scope>=0?d.fov/52:1)*(this.controls.get('ArrowRight')-this.controls.get('ArrowLeft'))
   d.pitch=clamp(d.pitch+dt*(this.controls.get('ArrowDown')-this.controls.get('ArrowUp')),-.31,1.44)
   this.director.draw(this.g,dt)
  }
  if(this.state==='cinema')this.audio.update(this.theatre.screening,this.theatre.silent,this.theatre.screening.p.yaw)
  else if(this.state==='strip'&&this.strip)this.audio.update(this.strip.sim,this.strip.race.paused||this.strip.race.completed)
  else this.audio.update(this.g,this.state!=='play'||!!this.g.matinee?.paused,this.g.matinee?this.g.p.yaw:this.city?.cam.yaw)
  requestAnimationFrame(this.frame)
 }
}
new Application()
