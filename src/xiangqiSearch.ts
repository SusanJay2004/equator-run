import {Side,Position,applyMove,undoMove,fromSquare,toSquare,legalMoves,other,threatened,signature,file,row,Chariot,Cannon,Horse,Soldier,Guard,Elephant,General} from './xiangqi'

// Scores favour the player to move. The stand-pat evaluation is only
// used at quiet nodes; check must be answered even at the horizon.
const worth=[0,30000,211,211,426,924,463,99]
const mate=29000
const positional=worth.map((value,piece)=>Int16Array.from({length:90},(_,q)=>{
 const x=file(q),advance=9-row(q),center=4-Math.abs(x-4)
 switch(piece){
  case Guard:return value+(center===4?7:0)
  case Elephant:return value+(x===4?9:0)
  case General:return value-advance*11+center*2
  case Chariot:return value+advance*3+center*3+(advance===8?30:0)
  case Cannon:return value+center*5+(advance===7?6:0)
  case Horse:return value+Math.min(advance,8)*4+center*8-(center===0?18:0)
  case Soldier:return value+(advance>=5?55+center*14+advance*5:advance*5)+(advance===8?33:0)-(advance===9?71:0)
  default:return 0
 }
}))
function valueOf(p:number,i:number){
 return p<0?-positional[-p][89-i]:positional[p][i]
}
function evaluate(b:Position,s:Side){
 let sum=0
 for(let i=0;i<90;i++)if(b[i])sum+=valueOf(b[i],i)
 return s*sum
}
export type Advice={move:number,score:number,nodes:number,depth:number}
export type Request={start:Position,side:Side,level:number,repeats?:string[],maxNodes?:number}
const strengths=[740,8200,33400,121000]
const plans=[1,3,4,6]
export function analyse({start,side,level,repeats=[],maxNodes}:Request):Advice{
 const budget=maxNodes||strengths[level]||20000
 const b=start.slice(),prior=new Set(repeats)
 const refute:number[]=[],scores=new Int32Array(8100)
 let count=0,exhausted=false
 const ordered=(moves:number[],s:Side,ply:number,guess:number)=>{
  const kill=refute[ply]
  for(const m of moves){
   const i=fromSquare(m),q=toSquare(m),p=b[i]
   scores[m]=(m===guess?999999:0)+(b[q]?12500+30*worth[Math.abs(b[q])]-worth[Math.abs(p)]:m===kill?7900:0)+s*(valueOf(p,q)-valueOf(p,i))
  }
  moves.sort((a,b)=>scores[b]-scores[a]||a-b)
 }
 const search=(depth:number,s:Side,ply:number,alpha:number,beta:number,check:boolean):number=>{
  if(++count>budget){exhausted=true;return 0}
  const quiet=depth<=0&&!check
  if(quiet){
   const value=evaluate(b,s)
   if(value>=beta||depth<=-3)return value
   if(value>alpha)alpha=value
  }
  const moves=legalMoves(b,s,quiet)
  if(!moves.length){
   if(quiet&&legalMoves(b,s).length)return alpha
   return -mate+ply
  }
  if(depth<=-5)return evaluate(b,s)
  ordered(moves,s,ply,-1)
  for(const m of moves){
   const take=applyMove(b,m)
   const reply=other(s)
   const score=-search(depth-1,reply,ply+1,-beta,-alpha,threatened(b,reply))
   undoMove(b,m,take)
   if(exhausted)return 0
   if(score>alpha)alpha=score
   if(alpha>=beta){
    if(!take)refute[ply]=m
    break
   }
  }
  return alpha
 }
 const moves=legalMoves(b,side)
 let best=moves[0]??-1,score=-mate,complete=0
 const maxDepth=plans[level]||4
 for(let depth=1;depth<=maxDepth&&moves.length;depth++){
  ordered(moves,side,0,best)
  let choice=moves[0],value=-mate-1
  for(const m of moves){
   const capture=applyMove(b,m),opp=other(side)
   const repeat=!capture&&prior.has(signature(b,opp))
   const seen=threatened(b,opp)
   const evalMove=level===0&&!seen?evaluate(b,side):-search(depth-1,opp,1,-mate-1,-value,seen)
   const result=evalMove-(repeat?54:0)
   undoMove(b,m,capture)
   if(exhausted)break
   if(result>value){choice=m;value=result}
   if(value===mate-1)break
  }
  if(exhausted)break
  best=choice;score=value;complete=depth
  if(score>=mate-13)break
 }
 return {move:best,score,nodes:count,depth:complete}
}
