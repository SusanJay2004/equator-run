import {clamp,max,min,RNG} from './math'
import {Board,candidates,Choice,fullBoard,movable,moves,pickSeed,pitAt,Player,sow,Step,storeOf} from './congkak'

export const lodgeNames=['翡翠亭','潮汐亭']
export const challengers=[
 {name:'阿蒂卡',tip:'头一回玩就从这局开始，对手会给你留个机会',reward:410},
 {name:'林叔',tip:'盯紧对面的空穴，小心他绕一圈回来收子',reward:620},
 {name:'莱拉',tip:'她是棋社擂主，尽量连走，别给她留一大堆贝壳',reward:947},
 {name:'今日一手',tip:'只选一穴，算一算怎么走能让最多贝壳进库',reward:270},
 {name:'同机双人',tip:'下排先走，轮流选穴，两个人共用一套鼠标或键盘',reward:0}
]
export type ClubLedger={played:number[];won:number[];high:number[];haul:number;solved:number;day:number;friends:number}
export function readLedger(v?:Partial<ClubLedger>):ClubLedger{
 const int=(a:unknown,top=999999)=>typeof a==='number'&&Number.isFinite(a)?clamp(Math.floor(a),0,top):0
 const set=(a:unknown,cap=999999)=>[0,1,2].map(i=>int(Array.isArray(a)?a[i]:0,cap))
 const played=set(v?.played)
 return {played,won:set(v?.won).map((n,k)=>min(n,played[k])),high:set(v?.high,98),
  haul:int(v?.haul,98),solved:int(v?.solved),day:int(v?.day),friends:int(v?.friends)}
}
export const shellDay=(now=Date.now())=>Math.floor((now+8*3600000)/86400000)
export function dailySeed(day:number){
 const r=new RNG((Math.imul(day,5830471)+79531)|1)
 for(let spin=0;spin<23;spin++){
  let b=fullBoard()
  for(let j=0;j<27&&!b.closed;j++){
   const h=r.pick(moves(b))
   b=sow(b,h)!.board
   if(j<7||b.closed||b.turn!==0)continue
   const list=moves(b).map(n=>({n,q:sow(b,n)!})).sort((a,b)=>b.q.gain-a.q.gain)
   if(list.length<3||list.some(a=>a.q.board.closed))continue
   const {q,n}=list[0]
   if(q.gain<4||q.gain-list[1].q.gain<2||q.gain>29)continue
   if(!q.capture&&j<17)continue
   return {b,target:q.gain,best:n}
  }
 }
 // Deterministic small example with one winning choice.
 const b:Board={turn:0,closed:false,pits:[0,1,0,1,2,0,1,33,3,8,1,7,14,0,0,27]}
 const k=moves(b).sort((i,j)=>sow(b,j)!.gain-sow(b,i)!.gain)[0]
 return {b,target:sow(b,k)!.gain,best:k}
}
export type Outcome={winner:Player|2;score:number[];reward:number;bonus:boolean;best:number;steps:number;assisted:boolean}
export type ShellSound='clink'|'palm'|'catch'|'extra'|'close'
type Snapshot={board:Board;turns:number;haul:number;last:string;seed:number}
export class ShellMatch{
 readonly game:number
 readonly venue:number
 readonly rng:RNG
 board:Board=fullBoard()
 table:number[]=[]
 hand=0
 turns=0
 last=''
 pos=-1
 elapsed=0
 passed=0
 steps:Step[]=[]
 step=0
 move?:Choice
 speed=1
 private botWait=.597
 private goal?:ReturnType<typeof dailySeed>
 private past:Snapshot[]=[]
 private assistance=false
 private gain=0
 highest=0
 hint=-1
 cursor=-1
 guide=false
 sounds:ShellSound[]=[]
 score?:Outcome
 rev=0
 constructor(public id:number,seed:number,public day=shellDay()){
  this.game=id%5;this.venue=Math.floor(id/5);this.rng=new RNG(seed||342391)
  if(this.puzzle){
   this.goal=dailySeed(day)
   this.board=this.goal.b
  }
  this.reveal()
 }
 get challenge(){return challengers[this.game]}
 player='林岚'
 get players(){return this.together?['玩家一','玩家二']:[this.player,this.puzzle?'棋社':this.challenge.name]}
 get together(){return this.game===4}
 get puzzle(){return this.game===3}
 get target(){return this.goal?.target??0}
 get human(){return this.board.turn===0||this.together}
 get moving(){return this.step<this.steps.length}
 get done(){return this.board.closed||this.puzzle&&this.turns>0}
 get active(){return !this.guide&&!this.done&&!this.moving}
 get ready(){return this.active&&this.human}
 get undoable(){return this.ready&&this.past.length>0}
 get transfer(){return this.moving?this.steps[this.step]:undefined}
 get factor(){return this.moving?clamp(this.passed/this.length):0}
 get finished(){return this.done&&!this.score}
 get helped(){return this.assistance}
 get length(){
  const s=this.steps[this.step]
  if(!s)return 1
  const span=s.kind==='seed'?.091:s.kind==='scoop'?.279:s.kind==='relay'?.16:.217
  const scale=max(1,this.steps.length/34)
  return s.kind==='scoop'||s.kind==='snatch'?span:span/scale
 }
 get deposited(){return this.table[storeOf(this.board.turn)]-this.board.pits[storeOf(this.board.turn)]}
 get chosen(){return this.hint>=0?sow(this.board,this.hint):undefined}
 private reveal(){
  this.table=this.board.pits.slice()
  const list=moves(this.board)
  this.cursor=list[Math.floor(list.length*.5)]??-1
  this.pos=this.hint=-1
  this.hand=this.step=this.passed=0
  this.steps=[]
  this.move=undefined;this.botWait=.527
  this.rev++
 }
 help(){
  if(!this.done){this.guide=!this.guide;this.rev++}
 }
 pace(){this.speed=this.speed===1?3:this.speed===3?9:1;this.rev++}
 suggest(){
  if(!this.ready||this.together||this.puzzle)return
  this.assistance=true
  this.cursor=this.hint=candidates(this.board,3)[0].i
  this.rev++
 }
 undo(){
  if(!this.undoable||this.together)return
  const q=this.past.pop()!
  this.board=q.board;this.turns=q.turns;this.highest=q.haul;this.last=q.last;this.rng.seed=q.seed
  this.assistance=true
  this.reveal()
 }
 scroll(j:number){
  if(!this.ready)return
  const a=moves(this.board)
  this.cursor=a[(a.indexOf(this.cursor)+j+a.length)%a.length]
  this.rev++
 }
 choose(i:number){
  if(!this.ready||!movable(this.board,i))return false
  this.past.push({board:this.board,turns:this.turns,haul:this.highest,last:this.last,seed:this.rng.seed})
  this.select(i)
  return true
 }
 column(i:number){return this.choose(pitAt(this.board.turn,i))}
 private select(i:number){
  const move=this.move=sow(this.board,i,true)!
  this.steps=move.steps;this.pos=i
  this.step=this.hand=this.passed=0
  this.hint=this.cursor=-1
  this.rev++
  this.sounds.push('palm')
 }
 private settle(){
  const now=this.transfer!
  if(now.from===-1)this.hand-=now.n
  else this.table[now.from]-=now.n
  if(now.to===-1)this.hand+=now.n
  else this.table[now.to]+=now.n
  this.pos=now.to===-1?now.from:now.to
  this.step++
  if(this.moving){
   const chime=now.kind==='snatch'||now.kind==='sweep'?'catch':now.kind==='relay'?'palm':'clink'
   if(this.sounds.length<2)this.sounds.push(chime)
   this.rev++
   return
  }
  const q=this.move!,turn=this.board.turn
  const made=q.capture?'跨行收走 '+q.capture+' 枚':q.replay?'入库连走':q.relays?'接播 '+q.relays+' 次':'换手'
  this.last=this.players[turn]+'　'+made+'　+'+q.gain
  if(!turn)this.highest=max(this.highest,q.gain)
  this.gain=q.gain
  this.turns++;this.board=q.board;this.reveal()
  this.sounds.push(this.done?'close':q.replay?'extra':q.capture?'catch':'clink')
 }
 tick(dt:number){
  if(this.guide||this.done)return
  this.elapsed+=dt
  if(this.moving){
   this.passed+=dt*this.speed
   while(this.moving&&this.passed>=this.length){
    this.passed-=this.length;this.settle()
   }
  }else if(!this.human){
   this.botWait-=dt*min(3,this.speed)
   if(this.botWait<=0)this.select(pickSeed(this.board,this.game,this.rng))
  }
 }
 finish(log:ClubLedger){
  if(!this.finished)return
  const i=this.game,score=[this.table[7],this.table[15]],steps=this.turns
  const winner=this.puzzle?this.gain>=this.target?0:1:score[0]===score[1]?2:score[0]>score[1]?0:1
  let reward=0,bonus=false
  if(this.puzzle){
   if(winner===0&&log.day<this.day){
    log.day=this.day;log.solved=min(999999,log.solved+1)
    reward=this.challenge.reward
   }
  }else if(this.together)log.friends=min(999999,log.friends+1)
  else{
   bonus=!log.won[i]&&winner===0
   log.played[i]=min(999999,log.played[i]+1)
   log.high[i]=max(log.high[i],score[0])
   log.haul=max(this.highest,log.haul)
   if(!winner){
    log.won[i]=min(999999,log.won[i]+1)
    reward=this.challenge.reward+(bonus?296:0)+(this.assistance?0:175)
   }else reward=winner===2?203:min(181,score[0]*4)
  }
  this.score={winner,score,reward,bonus,best:this.highest,steps,assisted:this.assistance}
  this.rev++
  return this.score
 }
 result(){
  const o=this.score
  if(!o)return ''
  if(this.puzzle)return o.winner===0?'单手入库 '+o.best+' 枚 · 解题成功':'入库 '+o.best+' 枚，目标 '+this.target+' 枚'
  if(o.winner===2)return '两边各得 '+o.score[0]+' 枚，平局'
  return this.players[o.winner]+'获胜'
 }
}
