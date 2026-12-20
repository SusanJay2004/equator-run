import {market,owner,columnOf,movable} from './congkak'
import {ShellMatch,lodgeNames} from './shellMatch'
import type {ShellTable} from './shellTable'

const button=(s:string,t:string,main=false)=>'<button type="button" data-action="ck-'+s+'"'+(main?' class="cgGold"':'')+'>'+t+'</button>'
const box=(i:number)=>'<div class="cgScore"><span id="cgPlayer'+i+'"></span><b id="cgBank'+i+'"></b></div>'
const el=(id:string)=>document.getElementById('cg'+id)!
const put=(id:string,value:string)=>{const e=el(id);if(e.textContent!==value)e.textContent=value}
function board(){
 const labels=Array.from({length:16},(_,i)=>{
  if(market(i))return '<span class="cgBig" id="cgStore'+i+'"></span>'
  return '<button type="button" id="cgPit'+i+'" class="cgPit" data-action="ck-pit'+i+'"><strong></strong></button><span class="cgNumber" id="cgList'+i+'"></span>'
 }).join('')
 return '<header>'+box(0)+'<div><small id="cgVenue"></small><strong id="cgTitle"></strong></div>'+box(1)+'</header>'+
 '<div id="cgPanel">'+labels+'</div>'+
 '<div class="cgNav">'+button('leave','离桌')+button('rules','规则')+button('pause','暂停')+'</div>'+
 '<section class="cgTip"><small id="cgRecap"></small><b id="cgCue"></b></section>'+
 '<footer>'+button('undo','悔棋')+button('hint','提示')+button('speed','1×')+button('club','换桌')+'</footer>'+
 '<div class="cgShade" id="cgCurtain" hidden><div class="cgSlip" id="cgSlip"></div></div>'
}
const guide='<small>CONGKAK　/　海边棋社</small><h2>把贝壳送回家</h2>'+
 '<p>下排归玩家一，库在左边。上排归对手，库在右边。点自己的一穴，沿顺时针每穴留一枚，跳过对方的库。也可以从左到右按 1 至 7 选穴。</p>'+
 '<p><b>最后一枚进自己的库</b>　再走一手。<br><b>落在已有贝壳的穴</b>　抓起整穴，继续往前播。<br><b>落在自己的空穴</b>　若正对面有贝壳，最后一枚和对面的贝壳一并入库，然后换手。<br><b>落在其他空穴</b>　换手。</p>'+
 '<p>棋社采用轮流开局。一排全空时，另一排的贝壳归那排的主人。双方共 98 枚，入库多的一方胜。今日一手只看这一步能收多少枚。</p>'+
 '<p class="cgFine">方向键选穴　回车落子　V 倍速　H 提示　Z 悔棋　F 离桌</p>'+
 button('rules','回到棋桌',true)
function award(a:ShellMatch){
 const o=a.score!
 const score=a.puzzle?o.best+' / '+a.target:o.score.join('　–　')
 const title=a.puzzle?'今日一手':lodgeNames[a.venue]+'　/　'+(a.together?'友谊赛':a.challenge.name)
 return '<small>'+title+'</small><h2>'+a.result()+'</h2>'+
 '<div class="cgLedger">'+score+'</div><p>'+(a.puzzle?'每天按新加坡时间更换棋题，当天只发一次奖励。':
 '共 '+o.steps+' 手。'+a.players[0]+'单手最高入库 '+o.best+' 枚。')+'</p>'+
 (o.reward?'<p>奖金 S$ '+o.reward+(o.bonus?'，含首胜奖励。':'。')+'</p>':'')+
 '<div class="cgActions">'+button('leave','离桌')+button('club','换桌')+button('again',a.puzzle?'重试':'再来一局',true)+'</div>'
}
export function shellKey(a:ShellMatch,k:string){
 const enter=k==='Space'||k==='Enter'||k==='KeyE'
 if(k==='KeyF')return 'leave'
 if(a.guide)return enter||k==='Escape'||k==='KeyL'?'rules':''
 if(k==='Escape'||k==='Tab')return 'pause'
 if(k==='KeyR')return 'again'
 if(k==='KeyT')return 'club'
 if(a.score)return enter?'again':''
 if(k==='KeyH')return 'hint'
 if(k==='KeyV')return 'speed'
 if(k==='KeyL')return 'rules'
 if(k==='KeyZ')return 'undo'
 if(k==='KeyA'||k==='ArrowLeft')return 'left'
 if(k==='KeyD'||k==='ArrowRight')return 'right'
 if(enter)return 'pit'+a.cursor
 if(/^(Digit|Numpad)[1-7]$/.test(k))return 'col'+(Number(k.slice(-1))-1)
 return ''
}
export class ShellHUD{
 root=el('Board')
 who?:ShellMatch
 serial=-1
 width=0
 height=0
 constructor(){
  this.root.innerHTML=board()
 }
 hide(){this.root.hidden=true;this.who=undefined}
 act(a:ShellMatch,s:string){
  if(s==='rules'&&!a.score){a.help();return}
  if(a.guide||a.done)return
  if(s==='hint')a.suggest()
  if(s==='undo')a.undo()
  if(s==='speed')a.pace()
  if(s==='left'||s==='right')a.scroll(s==='left'?-1:1)
  if(/^pit(1[0-5]|[0-9])$/.test(s))a.choose(Number(s.slice(3)))
  if(/^col[0-6]$/.test(s))a.column(Number(s[3]))
 }
 private layout(d:ShellTable){
  this.width=innerWidth;this.height=innerHeight
  for(let i=0;i<16;i++){
   const at=(e:HTMLElement,labels=false)=>{
    const {x,y}=d.project(i,labels)
    e.style.left=x+'%';e.style.top=y+'%'
   }
   if(market(i)){at(el('Store'+i));continue}
   const slot=el('Pit'+i)
   at(slot);at(el('List'+i),true)
   const ref=d.project(i===6||i===14?i-1:i+1)
   slot.style.width=Math.abs(ref.x-d.project(i).x)*.934+'%'
  }
 }
 private row(a:ShellMatch){
  for(let i=0;i<16;i++){
   if(market(i)){put('Store'+i,String(a.table[i]));continue}
   const hole=el('Pit'+i) as HTMLButtonElement,label=el('List'+i)
   const text=String(a.table[i])
   const active=a.ready&&movable(a.board,i)
   hole.disabled=!active
   hole.classList.toggle('cgPick',active&&a.cursor===i)
   hole.classList.toggle('cgHint',a.hint===i)
   hole.classList.toggle('cgPlay',a.moving&&a.pos===i)
   hole.querySelector('strong')!.textContent=active?String(columnOf(i)+1):''
   hole.setAttribute('aria-label',(owner(i)===0?'下':'上')+'排第 '+(columnOf(i)+1)+' 穴 '+text+' 枚')
   label.textContent=text
   label.classList.toggle('cgHot',active)
   label.classList.toggle('cgEmpty',a.table[i]===0)
  }
 }
 show(a:ShellMatch,d:ShellTable){
  this.root.hidden=false
  const fresh=this.who!==a||this.width!==innerWidth||this.height!==innerHeight
  if(fresh)this.layout(d)
  if(!fresh&&this.serial===a.rev)return
  this.serial=a.rev;this.who=a
  const turn=a.board.turn,person=a.players[turn]
  this.root.classList.toggle('cgNorth',turn===1)
  this.row(a)
  for(let i=0;i<2;i++){
   put('Player'+i,(i===0?'◀　':'')+a.players[i]+(i===1?'　▶':''))
   put('Bank'+i,String(a.table[i?15:7]))
  }
  put('Venue',lodgeNames[a.venue]+'　/　CONGKAK')
  put('Title',a.puzzle?'目标　+'+a.target+' 枚':person+(a.moving?'播棋':'的回合'))
  const s=a.transfer
  let cue=a.human?(a.together?person+'　':'')+'选'+(turn?'上排':'下排')+'的一穴'+(turn?'　→':'　←'):person+'正在选穴…'
  let recap=a.last||'本排沿箭头播，收进自己的大库'
  if(a.puzzle&&!a.moving)recap='今日一手　·　只走一步，入库最多'
  if(s){
   cue=({scoop:'抓起 '+s.n+' 枚',relay:'继续播　'+s.n+' 枚',seed:'手里还有 '+a.hand+' 枚',snatch:'跨行收走',sweep:'清点余子'})[s.kind]
   recap=person+'　入库 +'+a.deposited
  }else if(a.hint>=0){
   const q=a.chosen!
   cue='建议第 '+(columnOf(a.hint)+1)+' 穴　+'+q.gain+' 枚'
   recap=q.replay?'最后一枚落在库里，继续走':q.capture?'可以跨行收走 '+q.capture+' 枚':'兼顾这一步和下几手'
  }
  put('Cue',cue);put('Recap',recap)
  const button=(key:string)=>this.root.querySelector<HTMLButtonElement>('[data-action="ck-'+key+'"]')!
  button('undo').hidden=button('hint').hidden=a.puzzle||a.together
  button('undo').disabled=!a.undoable;button('hint').disabled=!a.ready
  button('speed').textContent='速度 '+a.speed+'×'
  this.root.classList.toggle('cgOverlay',!!a.guide||!!a.score)
  el('Curtain').hidden=!a.guide&&!a.score
  if(a.guide||a.score)el('Slip').innerHTML=a.guide?guide:award(a)
 }
}
