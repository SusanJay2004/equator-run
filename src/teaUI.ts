import {TableGame,regulars,puzzleBase,pieceRules} from './teaHouse'
import {diagram} from './teaPrint'
import {scoreCode,readScore} from './scorebook'
import {hosted} from './bay'
import {studies} from './studies'
import {Match,glyph,file,row,notation} from './xiangqi'
import {analyse,Request} from './xiangqiSearch'
import {clamp} from './math'
import type {Game} from './game'
import type {City} from './scene'
import type {TeaView} from './teaView'

declare const __CHESS_WORKER__:string

class TeaPlayer{
 private w?:Worker
 private wait?:{chess:TableGame,id:number,version:number,request:Request}
 private id=0
 private timer?:number
 private fallback(){
  this.w?.terminate();this.w=undefined
  const t=this.wait
  if(!t)return
  window.clearTimeout(this.timer)
  const move=analyse({...t.request,level:Math.min(1,t.request.level),maxNodes:4600}).move
  t.chess.reply(move,t.version)
  this.wait=undefined
 }
 think(q:TableGame){
  if(this.wait&&(this.wait.chess!==q||q.revision!==this.wait.version))this.stop()
  if(!q.request)return
  const request=q.request,id=++this.id
  this.wait={chess:q,id,version:q.revision,request}
  q.request=undefined
  this.timer=window.setTimeout(()=>this.fallback(),7400)
  try{
   if(!this.w){
    const url=URL.createObjectURL(new Blob([__CHESS_WORKER__],{type:'text/javascript'}))
    try{this.w=new Worker(url)}finally{URL.revokeObjectURL(url)}
    this.w.onerror=e=>{e.preventDefault();this.fallback()}
    this.w.onmessage=e=>{
     const t=this.wait
     if(!t||t.id!==e.data.id)return
     window.clearTimeout(this.timer)
     t.chess.reply(e.data.choice.move,t.version)
     this.wait=undefined
    }
   }
   this.w.postMessage({id,request})
  }catch{this.fallback()}
 }
 stop(){
  window.clearTimeout(this.timer)
  this.w?.terminate();this.w=undefined
  if(this.wait&&this.wait.version===this.wait.chess.revision)this.wait.chess.request=this.wait.request
  this.wait=undefined
 }
}

const num=(n:number)=>String(n).padStart(2,'0')
const btn=(id:string,text:string,style='',disable=false,key='')=>'<button type="button" data-action="tea-'+id+'" class="'+style+'"'+(disable?' disabled':'')+'>'+text+(key?'<kbd>'+key+'</kbd>':'')+'</button>'
const hint=(name:string,body:string)=>'<div><strong>'+name+'</strong><span>'+body+'</span></div>'
const tile=(name:string,word:string)=>'<header><small>'+word+'</small><h2>'+name+'</h2></header>'
const seal=(i:number)=>'<i class="seal seal'+i+'">'+['荣','琪','梁','弈'][i]+'</i>'
const level=(i:number)=>'<small>BLK 105　·　'+regulars[i].grade+'</small>'
function choices(q:TableGame){
 const a=q.log
 const list=regulars.map((r,i)=>{
  const line=a.rounds[i]
  const rec=line.length?'续局 · '+line.length+' 手':a.wins[i]?a.wins[i]+' 胜 · 独立 '+a.flawless[i]+' 胜':'首胜 S$ '+r.award
  return '<button type="button" class="teaPlayer" data-action="tea-join'+(i+1)+'">'+seal(i)+'<span><b>'+r.name+'</b>　'+r.title+level(i)+'</span><em>'+rec+'　›</em></button>'
 }).join('')
 return tile('楼下见','TOA PAYOH　/　X I A N G Q I')+'<p>105 座楼下，茶刚泡好。挑一桌，红方先走。</p><div class="teaRoster">'+list+'</div>'+
  (a.best.some(line=>line.length)?'<div class="teaBest"><small>最快胜局</small>'+a.best.map((line,i)=>line.length?btn('best'+i,regulars[i].name+' · '+line.length+' 手'):'').join('')+'</div>':'')+
  '<div class="teaPair">'+btn('puzzles','连将残局 <b>'+a.studies.filter(Boolean).length+' / '+studies.length+'</b>','teaPrime')+
  btn('join4',a.rounds[3].length?'双人续局':'同桌双人','teaPale')+'</div>'+
  '<footer>'+btn('help','规则')+btn('back','看棋盘')+btn('exit','离桌　↗')+'</footer>'
}
function problemList(q:TableGame){
 return tile('十局连将','PROBLEMS　/　10')+'<p>每一步都要将军。先想好黑方会怎么应。</p><div class="teaStudies">'+studies.map((p,i)=>{
  const state=q.log.studies[i]
  return btn('join'+(puzzleBase+i),'<small>'+num(i+1)+' · '+p.limit+' 手</small><strong>'+p.name+'</strong><em>'+(state===2?'★':state?'✓':'›')+'</em>',state?'teaSolved':'')
 }).join('')+'</div><footer><small>★ 独立完成　✓ 已完成</small>'+btn('tables','返回选桌')+'</footer>'
}
function rules(){
 return tile('落子之前','HOUSE RULES')+'<div class="teaRules"><p>红方先走。先点棋子，再点交点。青圈可以走，红圈能吃子，金圈表示键盘光标。方向键或 WASD 移动，Enter 落子。</p>'+
  hint('目标','将死对方。轮到你时没有合法走法也会输。将帅不能照面，不能送将。')+
  pieceRules.slice(1).map((s,i)=>hint(glyph(i+1)+' / '+glyph(-i-1),s)).join('')+
  hint('连将','残局中每一手红棋都须将军。在指定手数内将死黑方。使用提示或悔棋也能过关，独立解局得星。')+
  hint('和棋','双方只剩将帅和士象、同一局面三次、120 手不吃子或达到 512 手。连续长将方判负。每次落子计一手。')+
  hint('续局','电脑局和同桌双人每桌各存一局，退出后可接着下。同桌双人在一台设备上轮流走。')+
  hint('棋谱','按 L 复盘。左右键逐手翻，空格自动播放。P 存盘面图片，C 复制带进度的棋谱链接。')+
  hint('推演','在普通棋局的复盘中从任意一步接手，走出不同的变化。推演不计胜负，不影响原局存档。换桌可回原局。')+
  hint('快捷键','按 H 看提示，Z 悔棋，V 换视角，T 换桌，R 重开。')+'</div><footer>'+btn('back','知道了','teaPrime')+'</footer>'
}
function ledger(g:Match){
 const h=g.history
 let list=''
 for(let i=Math.max(0,Math.floor((h.length-1)/2)*2-10);i<h.length;i+=2){
  list+='<div><small>'+num(i/2+1)+'</small><b>'+h[i].word+'</b><span>'+(h[i+1]?.word||'　')+'</span></div>'
 }
 return '<div class="teaSteps">'+(list||'<em>红方先走</em>')+'</div>'
}
function captured(g:Match,s:number){
 const l=g.history.filter(t=>t.take*s>0).map(t=>glyph(t.take)).join(' ')
 return '<div class="teaTaken"><small>'+(s===1?'红':'黑')+'方失子</small>'+l+'</div>'
}
const status=(q:TableGame)=>{
 const g=q.match,m=g.last
 const who=q.local?'同桌双人':q.opponent.name
 const subtitle=q.practice?'推演　/　不计胜负':q.problem?'连将残局　/　'+num(1+q.id-puzzleBase):q.local?'PASS & PLAY':'TOA PAYOH　/　'+q.opponent.english
 const gameTitle=q.problem?q.problem.name:who
 const label=q.motion&&m?m.word:q.label
 return '<section class="teaStation">'+tile(gameTitle,subtitle)+
  '<div class="teaSpeaker">'+seal(q.local?3:q.place)+'<div><strong>'+who+'</strong><span>'+q.speaker+'</span></div></div>'+
  '<div class="teaRecord">'+ledger(g)+captured(g,1)+captured(g,-1)+'</div>'+
  '<div class="teaMini">'+(m?'第 '+g.history.length+' 手　'+m.word:'　')+'</div></section>'+
  '<section class="teaSide">'+
  '<div class="teaTurn '+(g.side===1?'redTurn':'')+'"><i></i><strong aria-live="polite">'+label+'</strong></div>'+
  '<div class="teaAlert">'+(g.check&&!q.over&&!q.motion?'将　军':q.thinking?'正在算棋…':q.hint>=0?'提示　'+notation(g.b,q.hint):q.problem?'红棋走 '+q.problem.limit+' 手':g.history.length+' 手')+'</div>'+
  '<div class="teaPad">'+btn('hint','提示','',q.thinking||!q.turn||q.over,'H')+btn('undo','悔棋','',!g.history.length||!!q.motion||!!g.result,'Z')+
  btn('view',['俯视','街景','斜视'][q.view],'',false,'V')+btn('log','复盘','',!g.history.length||!!q.motion,'L')+
  btn('help','规则','',false,'?')+btn('reset','重摆','',false,'R')+btn(q.problem?'puzzles':'tables',q.problem?'换题':'换桌','',false,'T')+btn('exit','离桌','',false,'Esc')+'</div></section>'+
  (q.over&&!q.motion?'<section class="teaFinish"><strong>'+q.label+'</strong><span>'+q.speaker+(q.reward?'　＋S$ '+q.reward:'')+'</span><div>'+
    (q.problem&&q.failed?btn('undo','悔棋'):q.problem?btn('next','下一局','teaPrime'):btn('tables','换桌'))+
    btn('new','再来一盘',q.failed||!q.problem?'teaPrime':'')+btn('log','复盘')+'</div></section>':'')
}

const popup=(s:string)=>'<section class="teaPaper">'+s+'</section>'
export class TeaUI{
 private view?:TeaView
 private owner?:TableGame
 private ai=new TeaPlayer()
 private root=document.getElementById('tea')!
 private board=document.getElementById('teaInput')!
 private layout=document.getElementById('teaContent')!
 private last=''
 private previous='play'
 private pick=-1
 private focus=-1
 private previousPanel=''
 private url=''
 private copyHint=''
 private async share(a:TableGame){
  const url=hosted+scoreCode(a.id,a.match,a.replayIndex)
  try{
   await navigator.clipboard.writeText(url)
   if(a!==this.owner||a.panel!=='replay')return
   this.copyHint='已复制棋谱'
   window.setTimeout(()=>{if(this.owner===a)this.copyHint=''},2500)
  }catch{
   if(a!==this.owner||a.panel!=='replay')return
   this.url=url
  }
 }
 constructor(){
  const zone=this.board
  zone.onpointermove=e=>{
   const a=this.owner
   if(!a||!this.view||e.pointerType==='touch'||a.view===2)return
   a.hover=this.view.hit(e.clientX,e.clientY)
   a.showCursor=false
   zone.style.cursor=a.hover>=0&&a.open?'pointer':'default'
  }
  zone.onpointerdown=e=>{
   const a=this.owner
   if(!a||!this.view||!a.open||e.button!==0)return
   if(a.view===2){a.view=0;return}
   this.pick=this.view.hit(e.clientX,e.clientY)
   a.hover=-1;a.showCursor=false
   if(this.pick>=0){
    a.select(this.pick)
    zone.setPointerCapture(e.pointerId)
   }else{a.selected=-1;a.hint=-1}
   e.preventDefault()
  }
  zone.onpointerup=e=>{
   if(this.pick>=0&&this.view&&this.owner?.selected===this.pick){
    const s=this.view.hit(e.clientX,e.clientY)
    if(s!==this.pick&&s>=0)this.owner.select(s)
   }
   this.pick=-1
  }
  zone.onpointercancel=()=>this.pick=-1
 }
 close(){
  this.root.hidden=true;this.last='';this.owner=undefined;this.ai.stop();this.focus=-1
 }
 control(c:string,g:Pick<Game,'chess'>):'leave'|undefined{
  const a=g.chess
  if(!a)return
  if(c==='exit')return 'leave'
  if(c==='print'){diagram(a);return}
  if(c==='share'){a.autoplay=false;this.url='';void this.share(a);return}
  if(c==='auto'){a.auto();return}
  if(c==='branch'){this.url=this.copyHint='';a.branch();return}
  if(c.startsWith('best')){
   const i=Number(c.slice(4))
   const rec=readScore(i+1,a.log.best[i]||[])
   if(rec)a.visit(rec)
   return
  }
  if(c.startsWith('join')){
   const id=Number(c.slice(4))
   if(id===a.id&&!a.over&&!a.practice&&a.match.history.length){a.panel='play';a.view=0;return}
   a.start(id,true)
  }else if(c==='next')a.start(puzzleBase+(a.id-puzzleBase+1)%studies.length)
  else if(c==='new')a.start(a.id,false,a.practice)
  else if(c==='help'){this.previous=a.panel;a.panel='rules'}
  else if(c==='back'){
   if(a.confirm){a.confirm=false;return}
   if(a.panel==='replay'){
    a.autoplay=false;a.panel=a.visiting?'tables':'play';a.visiting=false
    this.url=this.copyHint='';return
   }
   if(a.panel==='rules')a.panel=this.previous==='tables'?'tables':'play'
   else a.panel='play'
  }else if(c==='tables'||c==='puzzles')a.panel=c
  else if(c==='view')a.view=(a.view+1)%3
  else if(c==='reset'){
   if(!a.over&&a.match.history.length)a.confirm=true
   else a.start(a.id,false,a.practice)
  }else if(c==='hint'){if(a.view===2)a.view=0;a.suggest()}
  else if(c==='undo')a.back()
  else if(c==='log'){a.replayIndex=a.match.history.length;a.viewLog(0)}
  else if(c==='prev')a.viewLog(-1)
  else if(c==='nextMove')a.viewLog(1)
  else if(c==='first')a.viewLog(-1000)
  else if(c==='last')a.viewLog(1000)
  this.focus=-1
 }
 key(k:string,g:Pick<Game,'chess'>){
  const a=g.chess
  if(!a)return
  const go=(id:string)=>this.control(id,g)
  const select=k==='Enter'||k==='Space'
  if(a.confirm){
   if(select)return go('new')
   if(k==='Escape'||k==='KeyR')return go('back')
   return
  }
  if(a.panel==='replay'){
   if(k==='Space')return go('auto')
   if(k==='KeyP')return go('print')
   if(k==='KeyC'&&this.url)return
   if(k==='KeyC')return go('share')
   if(k==='KeyF')return go('branch')
   if(k==='ArrowRight'||k==='KeyD')return go('nextMove')
   if(k==='ArrowLeft'||k==='KeyA')return go('prev')
   if(k==='Home')return go('first')
   if(k==='End')return go('last')
   if(k==='Escape'||k==='KeyL'||select)return go('back')
   return
  }
  if(a.panel==='rules'){
   if(k==='Escape'||k==='Slash'||select)return go('back')
   this.layout.querySelector('.teaRules')?.scrollBy(0,k==='ArrowDown'?68:k==='ArrowUp'?-68:0)
   return
  }
  if(a.panel==='tables'||a.panel==='puzzles'){
   const cards=Array.from(this.layout.querySelectorAll<HTMLButtonElement>('button:not(:disabled)'))
   const l=cards.length
   if(k==='Escape')return go(a.panel==='tables'?'exit':'tables')
   if(k==='KeyT')return go(a.panel==='tables'?'puzzles':'tables')
   if(/^Digit\d$/.test(k)){
    const i=Number(k.slice(-1))||10
    if(a.panel==='puzzles')return go('join'+(puzzleBase+i-1))
    if(i<5)return go('join'+i)
    if(i===5)return go('puzzles')
   }
   if(!l)return
   if(select){cards[Math.max(0,this.focus)]?.click();return}
   let delta=k==='ArrowLeft'||k==='KeyA'?-1:k==='ArrowRight'||k==='KeyD'?1:0
   if(k==='ArrowUp'||k==='KeyW')delta=a.panel==='puzzles'?-2:-1
   if(k==='ArrowDown'||k==='KeyS')delta=a.panel==='puzzles'?2:1
   if(delta){
    this.focus=(Math.max(0,this.focus)+delta+l)%l
    cards.forEach((card,i)=>card.classList.toggle('teaFocus',i===this.focus))
    cards[this.focus].scrollIntoView({block:'nearest'})
   }
   return
  }
  if(k==='Escape'){
   if(a.view===2){a.view=0;return}
   if(a.selected>=0&&!a.over){a.selected=a.hint=-1;return}
   return 'leave'
  }
  if(k==='KeyV')return go('view')
  if(k==='KeyH')return go('hint')
  if(k==='KeyP')return go('print')
  if(k==='KeyR')return go('reset')
  if(k==='KeyZ')return go('undo')
  if(k==='KeyL'&&a.match.history.length&&!a.motion)return go('log')
  if(k==='KeyT')return go(a.problem?'puzzles':'tables')
  if(k==='Slash')return go('help')
  if(a.motion)return
  if(a.over&&select)return go(a.problem&&!a.failed?'next':'new')
  if(!a.open)return
  const x=file(a.cursor),y=row(a.cursor)
  if(select){
   if(a.view===2){a.view=0;return}
   a.showCursor=true;a.select(a.cursor);return
  }
  const fx=k==='KeyA'||k==='ArrowLeft'?-1:k==='KeyD'||k==='ArrowRight'?1:0
  const fy=k==='KeyW'||k==='ArrowUp'?-1:k==='KeyS'||k==='ArrowDown'?1:0
  if(fx||fy){
   a.cursor=clamp(x+fx,0,8)+9*clamp(y+fy,0,9)
   a.showCursor=true;a.hover=-1
  }
 }
 draw(g:Game,city:City,dt:number){
  const a=g.chess!
  const light=g.state
  light.rain=0;light.damage=light.flash=0
  city.draw(g.p,g.traffic,g.parked,light,dt,false,true,g)
  this.paint(a,city.tea!)
 }
 paint(a:TableGame,view:TeaView){
  this.root.hidden=false
  if(this.owner!==a){this.owner=a;this.last='';this.previousPanel='';this.pick=-1;this.url=this.copyHint=''}
  this.ai.think(a)
  this.view=view
  const busy=String(!a.open)
  if(this.board.getAttribute('aria-busy')!==busy)this.board.setAttribute('aria-busy',busy)
  const key=[a.id,a.epoch,a.panel,a.selected,a.confirm,a.thinking,a.match.history.length,a.label,a.speaker,a.motion>0,a.hint,a.view,a.replayIndex,a.failed,a.autoplay,this.url,this.copyHint].join('|')
  if(key===this.last)return
  this.last=key
  this.root.className='teaMode-'+a.panel+(a.view===2?' teaStreet':'')
  let html=''
  if(a.confirm)html=popup(tile('重新摆棋？','NEW GAME')+'<p>将替换这桌还没下完的棋。其他棋桌的进度会保留。</p><div class="teaPair">'+btn('back','继续下')+btn('new','重新开始','teaPrime')+'</div>')
  else if(a.panel==='tables')html=popup(choices(a))
  else if(a.panel==='puzzles')html=popup(problemList(a))
  else if(a.panel==='rules')html=popup(rules())
  else if(a.panel==='replay'){
   const h=a.match.history,g=a.shown
   const label=a.problem?a.problem.name:a.local?'双人':a.opponent.name
   html='<section class="teaStation">'+tile(a.visiting?'棋谱':'复盘',label+'　/　'+num(a.replayIndex))+'<div class="teaRecord">'+ledger(g)+'</div></section>'+
    '<section class="teaReview"><strong>'+a.replayIndex+' / '+h.length+'　'+(g.last?.word||'开局')+'</strong><div>'+
    btn('first','|‹','',!a.replayIndex)+btn('prev','上一手','',!a.replayIndex)+
    btn('nextMove','下一手','',a.replayIndex>=h.length)+btn('last','›|','',a.replayIndex>=h.length)+
    btn('auto',a.autoplay?'暂停':a.replayIndex===h.length?'从头播放':'自动播放')+
    btn('print','保存局面')+btn('share',this.copyHint||'分享棋谱')+
    (a.problem?'':btn('branch','从此推演','',!!g.result))+
    btn('back',a.visiting?'回到棋桌':'返回','teaPrime')+'</div>'+
    (this.url?'<input id="teaURL" aria-label="请复制棋谱链接" readonly value="'+this.url+'">':'')+'</section>'
  }else if(a.view===2)html='<div class="teaReturn">'+btn('view','回到棋盘','teaPrime',false,'V')+'</div>'
  else html=status(a)
  this.layout.innerHTML=html
  if(this.url)this.layout.querySelector<HTMLInputElement>('#teaURL')?.select()
  if(this.previousPanel!==a.panel){
   this.focus=-1;this.previousPanel=a.panel
  }
  if(this.focus>=0)this.layout.querySelectorAll('button:not(:disabled)')[this.focus]?.classList.add('teaFocus')
 }
}
