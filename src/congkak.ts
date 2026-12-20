/** East Coast Congkak. Bottom-right pit is 0, advancing to the left.
 * South owns 0..6 and 7 (left store), North owns 8..14 and 15.
 * We use alternating openings, and sweep the remaining row after a side
 * runs out. A deposit in an empty home captures iff its opposite is full.
 */
import {max,min,RNG} from './math'

export type Player=0|1
export type Board={pits:number[];turn:Player;closed:boolean}
export const opposite=(s:Player)=>(1-s) as Player
export const storeOf=(s:Player)=>7+8*s
export const pitAt=(s:Player,i:number)=>s===0?6-i:8+i
export const columnOf=(i:number)=>i>7?i-8:6-i
export const owner=(i:number):Player=>i<8?0:1
export const market=(i:number)=>i===7||i===15
export const paired=(i:number)=>14-i
export function fullBoard():Board{
 return {pits:Array.from({length:16},(_,i)=>market(i)?0:7),turn:0,closed:false}
}
export const movable=(board:Board,h:number)=>!board.closed&&Number.isInteger(h)&&h>=0&&h<16&&!market(h)&&board.pits[h]>0&&owner(h)===board.turn
export function moves(board:Board){
 const list:number[]=[]
 for(let i=0;i<7;i++){
  const k=pitAt(board.turn,i)
  if(movable(board,k))list.push(k)
 }
 return list
}
export const sumRow=(p:number[],s:Player)=>{
 let n=0
 for(let i=0;i<7;i++)n+=p[8*s+i]
 return n
}
type Transfer='scoop'|'relay'|'seed'|'snatch'|'sweep'
export type Step={from:number;to:number;n:number;kind:Transfer}
export type Choice={board:Board;steps:Step[];gain:number;replay:boolean;capture:number;relays:number;last:number}
export function sow(b:Board,h:number,show=false):Choice|undefined{
 if(!movable(b,h))return
 const p=b.pits.slice(),self=b.turn,next=opposite(self),bank=storeOf(self),skip=storeOf(next)
 let i=h,hand=0,relays=0,capture=0
 const steps:Step[]=[]
 const move=(from:number,to:number,n:number,kind:Transfer)=>{
  if(from===-1)hand-=n
  else p[from]-=n
  if(to===-1)hand+=n
  else p[to]+=n
  if(show)steps.push({from,to,n,kind})
 }
 move(i,-1,p[i],'scoop')
 // All relays walk the same ring. At least one seed goes to the bank in
 // every 15 placements, so a single move cannot loop indefinitely.
 while(hand){
  i=(i+1)&15
  if(i===skip)i=(i+1)&15
  move(-1,i,1,'seed')
  if(hand||i===bank)continue
  if(p[i]>1){
   move(i,-1,p[i],'relay')
   relays++
  }else if(owner(i)===self&&p[paired(i)]){
   capture=p[paired(i)]+1
   move(i,bank,1,'snatch')
   move(paired(i),bank,capture-1,'snatch')
  }
 }
 const closed=sumRow(p,0)===0||sumRow(p,1)===0
 if(closed)for(let k=0;k<16;k++)if(!market(k)&&p[k])move(k,storeOf(owner(k)),p[k],'sweep')
 const replay=!closed&&i===bank
 return {board:{pits:p,turn:replay?self:next,closed},steps,gain:p[bank]-b.pits[bank],replay,capture,relays,last:i}
}
export function evaluate(b:Board,s:Player){
 const p=b.pits
 const v=p[storeOf(s)]-p[storeOf(opposite(s))]
 if(b.closed)return v+(v>0?140:v<0?-140:0)
 const territory=(sumRow(p,s)-sumRow(p,opposite(s)))*.177
 return v+territory+(b.turn===s?1:-1)*1.724
}
function forecast(b:Board,s:Player,depth:number,alpha:number,beta:number):number{
 if(b.closed||depth<=0)return evaluate(b,s)
 const keep=s===b.turn
 let best=keep?-400:400
 for(const i of moves(b)){
  const child=sow(b,i)!
  const q=forecast(child.board,s,depth-1,alpha,beta)
  if(keep){best=max(best,q);alpha=max(alpha,best)}
  else{best=min(best,q);beta=min(beta,best)}
  if(alpha>=beta)break
 }
 return best
}
export function candidates(b:Board,level:number){
 const depth=level===0?0:level===1?1:level===2?2:3
 return moves(b).map(i=>{
  const q=sow(b,i)!
  const v=forecast(q.board,b.turn,depth,-401,401)
  return {i,v,bias:q.gain+(q.replay?8:0)}
 }).sort((a,b)=>b.v-a.v||b.bias-a.bias||a.i-b.i)
}
export function pickSeed(b:Board,difficulty:number,rng:RNG){
 const options=candidates(b,difficulty)
 if(!options.length)return -1
 const spread=options.length===1?1:difficulty===0?min(5,options.length):difficulty===1?min(3,options.length):1
 const ix=difficulty===1&&rng.chance(.684)?0:rng.int(spread)
 return options[ix].i
}
