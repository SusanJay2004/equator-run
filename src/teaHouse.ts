import {dist2,offset,Pose} from './math'
import {Match,red,black,file,row,notation,moveId,toSquare,fromSquare} from './xiangqi'
import {attack,defend,studies,studyBoard,checkingMoves} from './studies'
import type {Score} from './scorebook'
import type {Request} from './xiangqiSearch'
import type {World} from './world'
import {neighbourTables} from './residents'

export const regulars=[
 {name:'阿荣',title:'茶室伙计',grade:'入门',english:'RONG',unit:4,skin:3,award:470,
  hello:'我看着茶壶，你看着炮。先走吧。',take:'这步算在我那杯咖啡上。',warn:'慢慢想，别漏了身后那匹马。',loss:'等我收摊，再摆一盘。',win:'别急，摆回去再看一眼？'},
 {name:'安琪',title:'插画师',grade:'进阶',english:'ANGIE',unit:5,skin:9,award:970,
  hello:'椅子空着。来，红棋归你。',take:'画到这里，该收掉这条线了。',warn:'看清我下一笔要落在哪儿了吗？',loss:'你这盘走得漂亮，我得把它画下来。',win:'留张棋谱吧，下次换个开头。'},
 {name:'梁伯',title:'退休船长',grade:'高手',english:'CAPT. LEONG',unit:6,skin:6,award:1680,
  hello:'知道当年船上怎么打发长夜吗？',take:'过了河，回头就难了。',warn:'先顾船尾，别急着靠岸。',loss:'收锚。下一盘你掌舵。',win:'风向会变。下次再试。'}
]
export const pieceRules=['','将帅只能在九宫内沿直线走一格，不能隔空对面。','士在九宫里走一步斜线。','相走田，不能过河，田心不能有棋子。','马先走一直再走一斜，第一步不能被挡住。','车沿直线走，不能越子。','炮平时像车，吃子要隔着一枚棋子。','兵只能向前一步，过河后可以左右平移。']
export const puzzleBase=5,duet=4
export const doorCount=puzzleBase+studies.length
export const chessID=(s:string)=>{
 const v=/^#chess(?:=([1-9]|1[0-4]))?$/.exec(s)
 return v?Number(v[1]??0):-1
}
export function tableOf(id:number){
 if(id<=0||id===duet)return 0
 if(id<puzzleBase)return id-1
 return Math.min(2,Math.floor((id-puzzleBase)/3))
}
const tables=new WeakMap<World,ReturnType<typeof locations>>()
function locations(w:World){
 return regulars.map(n=>{
  const b=w.buildings.find(b=>b.unit===n.unit&&b.style==='hdb')!
  const t=neighbourTables(b)[0]
  const yaw=n.unit===5?0:Math.PI
  return {...t,yaw,door:{...offset(t,yaw,-2.309),y:.14,yaw}}
 })
}
export function tableSites(w:World){
 const list=tables.get(w)??locations(w)
 tables.set(w,list)
 return list
}
export function tableNear(w:World,p:Pose){
 if(p.y>1||p.z> -659||p.x> -570||p.x< -676)return -1
 return tableSites(w).findIndex(t=>dist2(t,p)<3.36**2)
}
export type ChessLog={wins:number[],studies:number[],rounds:number[][],flawless:number[],assisted:boolean[],best:number[][]}
export function readChess(src?:unknown):ChessLog{
 const obj=src as Partial<ChessLog>|null
 const stat=(n:unknown)=>typeof n==='number'&&Number.isInteger(n)&&n>=0&&n<1e6?n:0
 const rounds=(lines:unknown,count:number)=>Array.from({length:count},(_,i)=>{
  const line=Array.isArray(lines)?lines[i]:null
  if(!Array.isArray(line)||!line.length||line.length>512||line.some(m=>!Number.isInteger(m)||m<0||m>=8100))return []
  return line.slice() as number[]
 })
 return {wins:regulars.map((_,i)=>stat(obj?.wins?.[i])),
  studies:studies.map((_,i)=>Math.min(2,stat(obj?.studies?.[i]))),
  assisted:[0,1,2,3].map(i=>obj?.assisted?.[i]===true),
  flawless:regulars.map((_,i)=>stat(obj?.flawless?.[i])),
  rounds:rounds(obj?.rounds,4),best:rounds(obj?.best,3)}
}
export function boardName(id:number){
 return id===0?'楼下见':id===duet?'同桌双人':id>=puzzleBase?studies[id-puzzleBase].name:'对弈 · '+regulars[id-1].name
}
export const tableMenu=['楼下见','阿荣','安琪','梁伯','双人',...studies.map(s=>s.name)]

export type Effect='move'|'take'|'check'|'win'|'loss'|'hint'|'undo'
export class TableGame{
 match=new Match()
 selected=-1
 hover=-1
 cursor=58
 showCursor=false
 view=0
 hint=-1
 thinking=false
 answer=-1
 request?:Request
 revision=0
 aiTimer=0
 elapsed=0
 motion=0
 length=.36
 intro=0
 nextSound?:Effect
 changed=false
 pausing=false
 info=''
 infoTime=0
 reward=0
 prize=0
 helped=false
 failed=false
 confirm=false
 panel:'play'|'tables'|'puzzles'|'rules'|'replay'='play'
 replayIndex=0
 replay?:Match
 practice=false
 visiting=false
 autoplay=false
 private playback=0
 log:ChessLog
 epoch=0
 id:number
 place:number
 constructor(id:number,log:ChessLog){
  this.log=log;this.place=tableOf(id);this.id=Math.max(1,id)
  this.start(this.id,true)
  if(id===0)this.panel='tables'
 }
 get opponent(){return regulars[this.place]}
 get problem(){return this.id>=puzzleBase?studies[this.id-puzzleBase]:undefined}
 get turnsLeft(){return this.problem?this.problem.limit-Math.ceil(this.match.history.length/2):0}
 get local(){return this.id===duet}
 get active(){return this.panel==='play'&&!this.confirm&&!this.pausing}
 get over(){return !!this.match.result||this.failed}
 get turn(){return this.local||this.match.side===red}
 get open(){return this.active&&!this.over&&this.turn&&!this.motion&&this.intro>.54}
 get shown(){return this.panel==='replay'?this.replay!:this.match}
 get choice(){return this.shown.legal.filter(m=>fromSquare(m)===this.selected)}
 get label(){
  const g=this.match
  if(this.failed)return '再试一条路线'
  if(g.result){
   if(this.local)return g.result.winner===0?'和棋':g.result.winner===1?'红方胜':'黑方胜'
   return g.result.winner===1?this.problem?'解局成功':'你赢了':g.result.winner?'惜败':'和棋'
  }
  if(this.problem)return '连将 · 余 '+this.turnsLeft+' 手'
  if(this.thinking&&this.turn)return '寻找好棋'
  return this.local?g.side===1?'红方走':'黑方走':this.turn?'轮到你了':this.opponent.name+' 思考中'
 }
 get speaker(){
  if(this.infoTime>0)return this.info
  const m=this.match
  if(this.failed)return '要步步将军，黑方已经逃出了杀网。'
  if(m.result){
   const {kind,winner}=m.result
   if(this.problem&&winner===1)return '漂亮。你用 '+Math.ceil(m.history.length/2)+' 手解开了这局。'
   if(kind==='perpetual')return '同一方连续长将，长将方判负。'
   if(kind==='draw')return '同一局面出现三次，握手言和。'
   if(kind==='bare')return '双方只剩将帅和士象，握手言和。'
   if(kind==='long')return '达到本桌和棋手数，握手言和。'
   if(kind==='stalemate')return '无子可走，困毙。'
   if(this.local)return '将死。要不要换边再来？'
   return winner===1?this.opponent.loss:this.opponent.win
  }
  if(this.motion)return m.last?.word??''
  if(this.hint>=0)return '可以试试「'+notation(m.b,this.hint)+'」。'
  if(this.selected>=0)return pieceRules[Math.abs(m.b[this.selected])]
  if(this.problem)return '红先，每手都要将军。'+this.problem.limit+' 手内将死黑将。'
  if(this.local)return '两人轮流点选自己的棋子，红先。'
  if(m.check)return this.turn?this.opponent.warn:'将军。'
  if(!m.last)return this.opponent.hello
  if(!this.turn)return '让我再想一想。'
  return m.last.take?this.opponent.take:'轮到红方，选棋子，再选落点。'
 }
 say(msg:string,seconds=2.6){this.info=msg;this.infoTime=seconds}
 private cancel(){
  this.revision++;this.thinking=false;this.request=undefined;this.answer=-1
 }
 start(id:number,resume=false,practice=false){
  if(!Number.isInteger(id)||id<1||id>=doorCount)return
  this.cancel()
  this.id=id
  this.place=tableOf(id)
  this.match=new Match(this.problem?studyBoard(id-puzzleBase):undefined)
  this.elapsed=this.reward=this.motion=this.intro=this.aiTimer=this.infoTime=0
  this.confirm=this.failed=this.helped=this.pausing=false
  this.panel='play';this.replay=undefined
  this.practice=practice;this.autoplay=false;this.visiting=false
  this.hint=this.selected=this.hover=-1;this.cursor=58
  this.view=0;this.showCursor=false;this.nextSound=undefined
  this.epoch++
  if(!this.problem&&!practice){
   const line=this.log.rounds[id-1]
   if(resume&&line.length){
    const ok=line.every(m=>this.match.play(m))
    if(ok&&!this.match.result){
     this.helped=this.log.assisted[id-1];this.say('已接上第 '+this.match.history.length+' 手。')
    }else this.match=new Match()
   }
   this.record()
  }
 }
 private record(){
  if(!this.problem&&!this.practice){
   this.log.rounds[this.id-1]=this.over?[]:this.match.moves
   this.log.assisted[this.id-1]=this.helped
  }
  this.changed=true
 }
 private settle(){
  const g=this.match
  if(this.practice||this.local||g.result?.winner!==red)return
  if(this.problem){
   const i=this.id-puzzleBase
   this.reward=!this.log.studies[i]?120*this.problem.limit:0
   this.log.studies[i]=Math.max(this.log.studies[i],this.helped?1:2)
  }else{
   const i=this.place
   const first=this.log.wins[i]===0
   this.log.wins[i]++
   if(!this.helped)this.log.flawless[i]++
   this.reward=first?this.opponent.award:Math.floor(this.opponent.award*.22)
   if(!this.log.best[i].length||g.history.length<this.log.best[i].length)this.log.best[i]=g.moves
  }
  this.prize+=this.reward
 }

 private animate(m:number){
  const g=this.match
  const a=fromSquare(m),b=toSquare(m)
  this.cancel()
  this.selected=this.hint=this.hover=-1;this.replay=undefined
  this.length=.311+Math.min(.27,Math.hypot(file(a)-file(b),row(a)-row(b))*.032)
  this.motion=this.length;this.aiTimer=.497+this.length;this.infoTime=0
  this.cursor=b
  if(this.problem&&!g.result){
   if(this.turnsLeft<=0)this.failed=true
   else if(this.turn&&!Number.isFinite(attack(g.b,this.turnsLeft).distance))this.failed=true
  }
  if(this.over)this.settle()
  this.record()
 }
 select(square:number){
  if(!this.open||square<0||square>89||!Number.isInteger(square))return false
  const g=this.match,p=g.b[square]
  this.cursor=square;this.infoTime=0
  if(this.selected===square){this.selected=this.hint=-1;return true}
  if(p*g.side>0){
   this.hint=-1;this.selected=square
   if(!this.choice.length)this.say(g.check?'先解将，得换一枚棋。':'这枚棋暂时不能动。')
   return true
  }
  if(this.selected<0){
   this.say(this.local?'先选'+(g.side===red?'红':'黑')+'方棋子。':'先点一枚红棋。')
   return false
  }
  const m=moveId(this.selected,square)
  if(!g.legal.includes(m)){
   this.say(g.check?'还在被将军。试试挡将、吃子或走开。':pieceRules[Math.abs(g.b[this.selected])])
   return false
  }
  if(this.problem&&!checkingMoves(g.b).includes(m)){this.say('这是连将题，每步都要将军。');return false}
  if(!g.play(m))return false
  this.animate(m)
  return true
 }
 suggest(){
  if(!this.open||this.thinking)return
  this.helped=true;this.record()
  this.infoTime=0
  this.thinking=true
  this.revision++
  if(this.problem){
   const best=attack(this.match.b,this.turnsLeft)
   this.reply(best.choice,this.revision)
  }else this.ask(2)
 }
 private ask(level:number){
  this.request={start:this.match.b.slice(),side:this.match.side,level,repeats:this.match.history.slice(-21).map(t=>t.key)}
 }
 reply(m:number,version:number){
  if(this.revision!==version||!this.thinking||this.over)return false
  const g=this.match
  this.request=undefined;this.thinking=false
  if(!g.legal.includes(m)){
   if(this.turn){this.say('没有找到提示');return false}
   m=g.legal[0]
   if(m===undefined)return false
  }
  if(this.turn){
   this.hint=m;this.cursor=this.selected=fromSquare(m);this.infoTime=0;this.nextSound='hint'
  }else this.answer=m
  return true
 }
 back(){
  if(!this.active||this.motion||this.match.result||!this.match.history.length)return false
  this.cancel()
  this.failed=false;this.replay=undefined
  this.match.undo()
  if(!this.local&&!this.turn)this.match.undo()
  this.epoch++;this.helped=true
  this.hint=this.selected=-1;this.infoTime=0
  this.nextSound='undo'
  this.say('已悔棋')
  this.record()
  return true
 }
 visit(s:Score){
  this.start(s.id,false,true)
  this.visiting=true;this.match=s.game
  this.replayIndex=s.at
  this.intro=1;this.changed=true
  this.viewLog(0)
 }
 branch(){
  const game=this.replay
  if(this.panel!=='replay'||!game||game.result||this.problem)return false
  // This variation gets its own match. Leave the resident's saved game alone.
  this.start(this.id,false,true)
  this.match=game;this.intro=1;this.changed=true
  this.say('推演中 · 不会覆盖原局，也不计胜负。')
  return true
 }
 auto(){
  if(this.panel!=='replay')return
  if(this.replayIndex===this.match.history.length)this.viewLog(-1000)
  this.autoplay=!this.autoplay;this.playback=.637
 }
 viewLog(delta:number,automatic=false){
  const history=this.match.history
  if(!automatic)this.autoplay=false
  if(this.view===2)this.view=0
  this.panel='replay'
  this.replayIndex=Math.max(0,Math.min(history.length,this.replayIndex+delta))
  const r=this.replay??=new Match(this.problem?studyBoard(this.id-puzzleBase):undefined)
  while(r.history.length>this.replayIndex)r.undo()
  for(let i=r.history.length;i<this.replayIndex;i++)r.play(history[i].id)
  if(this.replayIndex===history.length)this.autoplay=false
  if(automatic)this.nextSound=r.last?.take?'take':'move'
  this.epoch++
 }
 tick(dt:number){
  this.intro=Math.min(1,this.intro+dt)
  if(this.panel==='replay'&&this.autoplay&&!this.pausing){
   this.playback-=dt
   if(this.playback<=0){this.viewLog(1,true);this.playback=1.21}
  }
  if(!this.active)return
  this.elapsed+=dt;this.aiTimer=Math.max(0,this.aiTimer-dt)
  this.infoTime=Math.max(0,this.infoTime-dt)
  const g=this.match
  if(this.motion>0){
   this.motion=Math.max(0,this.motion-dt)
   if(!this.motion)this.nextSound=this.over?this.failed||!this.local&&g.result?.winner===black?'loss':'win':
     g.check?'check':g.last.take?'take':'move'
   return
  }
  if(this.turn||this.over||this.intro<.56)return
  if(this.answer>=0){
   if(!this.aiTimer){
    const m=this.answer
    if(g.play(m))this.animate(m)
    else this.cancel()
   }
  }else if(!this.thinking){
   this.thinking=true;this.revision++
   if(this.problem)this.reply(defend(g.b,this.turnsLeft).choice,this.revision)
   else this.ask(this.id-1)
  }
 }
}
