import {el,escape,fill,visible} from '../client/dom'
import {entry,primary,slim} from '../client/ui'
import type {Session} from '../client/main'
import type {Interior} from './stage'
import type {Input} from '../../motion'
import {byId} from '../places'

export type Listing={name:string;detail?:string;sign?:string;tag?:string}
export type Result={title:string;detail:string;score?:string;reward?:number}
// Modular presentation for venues whose simulator runs only once a
// programme or an opponent has been chosen. Stream the actual street
// on the way in. Keep external controls out of live action and replays.
export abstract class Programme implements Interior{
 protected lobby:'list'|'pause'|'play'|'result'='list'
 protected selection=0
 protected options:Listing[]=[]
 protected report?:Result
 protected built=false
 private delay=0
 constructor(readonly a:Session,readonly id:string){}
 get yaw(){return this.a.point.yaw}
 get entrance(){return byId(this.id)!}
 protected abstract begin(i:number):void
 protected abstract advance(k:Input,dt:number):void
 protected abstract paint(dt:number):void
 protected abstract action(op:string,e?:Event):void
 protected abstract press(code:string,e?:KeyboardEvent):void
 protected abstract teardown():void
 protected setup(options:Listing[],pick=0,start=false){
  this.options=options
  this.selection=options[pick]?pick:0
  if(start)this.start(this.selection)
  else this.list()
 }
 protected list(){
  this.reset()
  this.lobby='list'
  this.display()
 }
 protected shortcuts(k:string){
  if(k==='KeyR')this.start(this.selection)
  else if(k==='KeyF')this.a.rooms.exit()
  else if(k==='Escape'||k==='Tab')this.pause()
  else if(k==='KeyP')this.capture=true
  else return false
  return true
 }
 private capture=false
 protected pause(){
  this.lobby='pause'
  this.display()
 }
 protected finish(r:Result){
  this.report=r
  this.a.save()
  this.lobby='result'
  this.delay=.45
  this.display()
 }
 protected reset(){
  if(this.built)this.teardown()
  this.built=false
  this.delay=0
  this.a.controls.clear()
 }
 private preview(t:Listing){
  const r=this.report
  if(this.lobby==='result'&&r)return '<div class="lobby-score"><h3>'+escape(r.title)+'</h3>'+
   (r.score?'<strong>'+escape(r.score)+'</strong>':'')+
   '<p>'+escape(r.detail)+'</p>'+(r.reward?'<b>+ S$ '+Math.round(r.reward)+'</b>':'')+'</div>'
  return '<div class="lobby-score"><h3>'+escape(t.name)+'</h3><p>'+escape(t.detail||'')+'</p></div>'
 }
 protected actions(){return ''}
 protected display(){
  const m=this.lobby
  if(m==='play'){visible('lobby',false);return}
  const t=this.entrance,n=m==='list'?t.title:m==='pause'?'已暂停':t.title
  const row=this.options[this.selection]
  const detail=m==='list'?this.options.map((q,j)=>entry('desk-go|'+j,q.sign||'gamepad',q.name,q.detail||'',q.tag||'',j===this.selection)).join(''):
   this.preview(row)+(m==='pause'?entry('desk-resume','play','继续'):'')+entry('desk-restart','rewind','重新开始')+entry('desk-back','book','选择项目')
  fill('lobby','<article class="drawer"><header class="opposite"><div><small class="overline">'+escape(t.en)+'</small><h2>'+escape(n)+'</h2></div></header>'+
   '<div class="sheet" data-wheel>'+detail+this.actions()+'</div><footer class="opposite">'+slim('desk-leave','返回街面','back')+
   primary(m==='list'?'desk-go|'+this.selection:m==='pause'?'desk-resume':'desk-back',m==='list'?'开始':m==='pause'?'继续':'选项目','play')+'</footer></article>')
  visible('lobby',true)
  el('lobby').querySelector('.entry.current')?.scrollIntoView({block:'nearest'})
 }
 protected start(i:number){
  if(!this.options[i])return
  this.reset()
  this.selection=i
  this.report=undefined
  this.lobby='play'
  this.display()
  this.begin(i)
  this.built=true
  this.a.r.d.invalidate()
 }
 command(cmd:string,e?:Event){
  if(this.lobby==='play'){this.action(cmd,e);return}
  const [op,arg]=cmd.split('|')
  if(op==='desk-leave'){this.a.rooms.exit();return}
  if(op==='desk-resume'&&this.lobby==='pause'){
   this.a.controls.clear()
   this.lobby='play';this.display()
  }else if(op==='desk-go')this.start(+arg)
  else if(op==='desk-restart')this.start(this.selection)
  else if(op==='desk-back')this.list()
 }
 key(k:string,e?:KeyboardEvent){
  if(this.lobby==='play'){this.press(k,e);return}
  const list=this.lobby==='list',pause=this.lobby==='pause'
  if(k==='Escape'||k==='Backspace'){
   this.command(list?'desk-leave':pause?'desk-resume':'desk-back')
   return
  }
  if(k==='KeyF'){this.a.rooms.exit();return}
  if(this.delay>0)return
  if(list&&/^Digit[1-9]$/.test(k)){this.start(+k.slice(-1)-1);return}
  if(k==='Space'||k==='Enter'||k==='KeyE'){
   const b=document.activeElement
   if(b instanceof HTMLButtonElement&&el('lobby').contains(b)){b.click();return}
   this.command(list?'desk-go|'+this.selection:pause?'desk-resume':'desk-back')
  }else if(k==='KeyR')this.start(this.selection)
  else if(k==='Tab'||k.startsWith('Arrow')){
   const btn=Array.from(el('lobby').querySelectorAll<HTMLButtonElement>('button'))
   const i=btn.indexOf(document.activeElement as HTMLButtonElement)
   const j=k==='ArrowUp'||k==='ArrowLeft'||e?.shiftKey?-1:1
   btn[(i<0?j<0?btn.length-1:0:(i+j+btn.length)%btn.length)].focus()
  }
 }
 tick(k:Input,dt:number){
  this.delay=Math.max(0,this.delay-dt)
  if(this.lobby==='play')this.advance(k,dt)
 }
 draw(dt:number){
  if(this.built)this.paint(this.lobby==='play'?dt:0)
  else this.a.r.render(dt,{steady:true})
  if(this.capture){
   this.capture=false
   const a=document.createElement('a')
   a.href=this.a.r.d.r.domElement.toDataURL('image/png')
   a.download='Equator-2070-'+this.id+'-'+Date.now()+'.png'
   a.click()
  }
 }
 close(){
  this.reset()
  visible('lobby',false);fill('lobby','')
  this.a.save()
 }
}
