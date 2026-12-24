import {reels,photoBounds,type RiverFilm} from '../../riverFilm'
import {RiverHUD} from '../../riverHud'
import {emulsions,printCard,printOne,stripOf,keepWindow,coverKey,develop,png,proof} from '../../filmLab'
import {voyage,tripPlan} from './waterway'
import {RiverView} from './riverView'
import {Programme} from './program'
import type {Session} from '../client/main'
import {entry,primary,slim} from '../client/ui'
import type {Input} from '../../motion'
import {fill,visible,toast,escape} from '../client/dom'

export class Cruise extends Programme{
 private ui=new RiverHUD()
 private view!:RiverView
 film!:RiverFilm
 readonly scenes=tripPlan
 grade=0
 galleryCover=-1
 showArchive=true
 filmReel=0
 private gallery=false
 get profile(){return this.a.db}
 get riverRoll(){return this.rolls.get(this.filmReel)}
 save(){this.a.save()}
 constructor(a:Session,id:string,private rolls:Map<number,RiverFilm>){
  super(a,id)
  const pl=this.profile.river
  this.grade=pl.tint;this.filmReel=pl.pick>=6?1:0
  this.gallery=id==='prints'
  this.setup([
   ...reels.map((r,j)=>({name:r.name,detail:j?'18:45  ·  桥灯、双船和滨海湾烟花':'09:34  ·  克拉码头、河畔水獭和鱼尾狮',sign:'camera',tag:pl.sheets[j]?pl.sheets[j]+' / 600':'六张'})),
   {name:'自由乘船',detail:'沿用漫游的时钟和天气 · 随时下载照片',sign:'waves'}
  ])
 }
 protected actions(){
  return this.lobby==='pause'?'':entry('album-roll','book','星海照相 · 冲印底片','原色、蜜糖、月光和银盐 · 明信片')
 }
 protected display(){
  if(!this.gallery){super.display();return}
  const k=coverKey(this),strip=stripOf(this),any=strip.some(f=>f.src)
  const choose=(op:string,caption:string,on:boolean)=>'<button data-cmd="proof|'+op+'" aria-pressed="'+on+'">'+caption+'</button>'
  const tabs=reels.map((r,j)=>choose('roll'+j,r.name,j===this.filmReel)).join('')
  const source=this.riverRoll?choose('switch',this.showArchive?'历次最佳':'本次底片',true):''
  const images=strip.map(t=>'<button class="rr-shot" '+(!t.src?'disabled':'')+' data-cmd="proof|pick'+t.key+'" aria-pressed="'+(k===t.key)+'">'+
   (t.src?'<img src="'+t.src+'" style="filter:'+emulsions[this.grade].effect+'" alt="">':'<i>—</i>')+
   '<small>'+escape(t.name)+(t.src?'　'+t.score:'')+'</small></button>').join('')
  const treatment=emulsions.map((e,i)=>choose('grade'+i,e.name,this.grade===i)).join('')
  fill('lobby','<article class="drawer rr-lab"><header><small class="overline">SOUTH WIND  /  PRINT ROOM</small><h2>星海照相</h2></header>'+
   '<div class="sheet" data-wheel><div class="rr-tabs">'+tabs+source+'</div><div class="rr-proofs">'+images+'</div>'+
   (any?'<div class="rr-tabs">'+treatment+'</div>'+entry('proof|card','book','下载明信片','选中的照片会放大在左上角 · 2460 × 2076')+
    entry('proof|image','camera','下载所选照片','1440 × 960 · PNG')+entry('proof|hang','star','放进橱窗','河畔路过时也能看见'):'<p>这卷还没拍过。搭南风号试试。</p>')+
   '</div><footer class="opposite">'+slim('desk-leave','返回街面','back')+primary('proof|board','乘船','waves')+'</footer></article>')
  visible('lobby',true)
 }
 private async sheet(cmd:string){
  if(cmd==='board'){this.gallery=false;this.start(this.filmReel);return}
  if(cmd==='image'||cmd==='card'||cmd==='hang'){
   try{
    if(cmd==='image')await printOne(this)
    else if(cmd==='card')await printCard(this)
    else {await keepWindow(this);toast('橱窗已换上这张照片。')}
   }catch{toast('照片处理失败，请稍后再试。')}
   return
  }
  if(/^roll[01]$/.test(cmd)){this.filmReel=+cmd.slice(-1);this.galleryCover=-1}
  if(cmd==='switch'){this.showArchive=!this.showArchive;this.galleryCover=-1}
  if(/^grade[0-3]$/.test(cmd))this.grade=+cmd.slice(-1)
  if(/^pick(\d|1[01])$/.test(cmd))this.galleryCover=+cmd.slice(4)
  this.display()
 }
 command(cmd:string,e?:Event){
  if(cmd==='album-roll'&&!this.gallery){this.gallery=true;this.display();return}
  if(this.gallery&&cmd.startsWith('proof|')){void this.sheet(cmd.slice(6));return}
  super.command(cmd,e)
 }
 key(k:string,e?:KeyboardEvent){
  if(this.gallery){
   if(k==='Escape'||k==='Backspace'){this.gallery=false;this.list();return}
   if(k==='Enter'){void this.sheet('board');return}
   if(/^Digit[1-6]$/.test(k)){void this.sheet('pick'+(this.filmReel*6+Number(k.slice(-1))-1));return}
   if(k==='KeyF')this.a.rooms.exit()
   return
  }
  super.key(k,e)
 }
 protected begin(i:number){
  this.gallery=false
  this.film=voyage(i===1?1:0,i===2)
  this.view=new RiverView(this.a,this.film)
 }
 protected teardown(){
  this.ui.hide();this.view.dispose()
 }
 protected paint(dt:number){
  this.view.draw(dt)
  if(this.lobby==='play')this.ui.show(this.film,this.a.touch)
  else this.ui.hide()
 }
 protected action(){}
 private captureFrame(){
  const f=this.film,d=this.a.r.d,prev=f.frames[f.shot]
  f.capture()
  if(!f.pending&&!f.click)return
  const q=d.quality,s=d.scale
  try{
   d.resize(q<2?2:q,1,1575,1050,true)
   this.view.draw(0,true)
   const canvas=d.canvas,g=photoBounds(canvas.width,canvas.height),c=develop(1440,960)
   c.drawImage(canvas,g.x,g.y,g.w,g.h,0,0,1440,960)
   if(f.pending){
    const j=f.pending.frame,p=proof(c.canvas)
    if(!p)throw Error()
    f.large[j]=c.canvas.toDataURL('image/jpeg',.971)
    f.proofs[j]=p
   }else png(c.canvas,'River-'+Math.round(100*f.clock))
  }catch{
   if(f.pending)f.frames[f.shot]=prev
   f.say('冲印失败，按 R 重拍')
  }finally{
   f.pending=undefined;f.click=false
   d.resize(q,s);d.invalidate();this.a.r.restartRate()
  }
 }
 protected press(k:string){
  const f=this.film
  if(k==='KeyR'){f.reset();this.a.r.d.invalidate();return}
  if(this.shortcuts(k))return
  if(k==='KeyV')f.switchView()
  else if(k==='KeyU')f.toggle()
  else if(k==='KeyH')f.clean=!f.clean
  else if(k==='KeyC')f.slow=!f.slow
  else if(k==='Space'||k==='Enter'||k==='KeyE')this.captureFrame()
  else if(k==='Equal'||k==='Minus')f.magnify(k==='Equal'?-4:4)
 }
 drag(dx:number,dy:number){if(this.lobby==='play')this.film.drag(dx*.003,dy*.003)}
 zoom(d:number){if(this.lobby==='play')this.film.magnify(Math.sign(d)*3.5)}
 protected advance(k:Input,dt:number){
  const a=this.a,f=this.film,b=a.db.river,c=a.controls
  const x=c.has('ArrowRight')-c.has('ArrowLeft'),y=c.has('ArrowUp')-c.has('ArrowDown')
  if(x||y)f.drag(x*dt*.391,y*dt*.391)
  f.advance(dt,a.i.clock)
  if(!f.over)return
  if(f.free){this.list();return}
  this.rolls.set(f.reel,f)
  this.filmReel=f.reel;this.galleryCover=-1;this.showArchive=false
  b.voyages++
  b.sheets[f.reel]=Math.max(b.sheets[f.reel],f.score)
  for(const [i,v] of f.frames.entries()){
   if(!v||!f.proofs[i])continue
   if(v.points>=b.best[v.key]){b.best[v.key]=v.points;b.photos[v.key]=f.proofs[i]}
   if(b.pick<0)b.pick=v.key
  }
  a.db.money+=f.pay
  this.finish({title:f.plan.name,score:f.score+' / 600',detail:'收录 '+f.count+' 张  ·  手动佳作 '+f.skills+' 张',reward:f.pay})
 }
}
