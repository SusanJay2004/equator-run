import {Position,legalMoves,position,applyMove,undoMove,threatened} from './xiangqi'

export const studies=[
 {name:'闸门',tag:'车',limit:1,pieces:[[3,0,-2],[4,0,-1],[4,1,-2],[5,3,4],[7,4,5],[8,8,-6],[4,9,1]]},
 {name:'金钩',tag:'马',limit:1,pieces:[[4,0,-1],[3,4,4],[1,5,-7],[4,6,6],[4,9,1]]},
 {name:'借东风',tag:'炮',limit:1,pieces:[[4,0,-1],[5,0,-2],[7,0,4],[4,1,-2],[2,2,-5],[4,2,4],[6,4,6],[1,5,-7],[7,6,-4],[4,9,1]]},
 {name:'双线',tag:'车',limit:2,pieces:[[4,0,-1],[7,0,-6],[4,1,-2],[3,3,5],[6,5,5],[8,6,-7],[3,9,1]]},
 {name:'回身',tag:'马',limit:2,pieces:[[4,0,-1],[5,0,-2],[2,1,5],[3,1,4],[5,5,4],[0,7,-7],[5,9,1]]},
 {name:'隔海',tag:'炮',limit:2,pieces:[[1,0,5],[5,0,-2],[8,0,-5],[4,1,-1],[6,1,6],[7,5,6],[2,6,-7],[1,8,-7],[5,9,1]]},
 {name:'走廊尽头',tag:'车',limit:3,pieces:[[7,0,7],[4,1,-1],[7,1,4],[5,2,-2],[5,5,5],[3,9,1]]},
 {name:'雨中三岔',tag:'马',limit:3,pieces:[[4,0,-1],[3,1,4],[1,4,5],[5,4,4],[6,5,-7],[7,5,-6],[5,9,1]]},
 {name:'双响',tag:'炮',limit:3,pieces:[[3,0,-2],[4,0,-1],[3,3,6],[7,4,-4],[4,5,6],[7,6,5],[8,7,-6],[3,9,1]]},
 {name:'最后一兵',tag:'兵',limit:3,pieces:[[1,0,4],[7,0,5],[4,1,-1],[4,3,7],[4,9,1]]}
]
export function studyBoard(i:number){return position(studies[i].pieces)}

// Only checking moves count in a continuous-check puzzle. Work backwards
// from mate, testing every black response. Return the black defence that
// forces the longest line or the first escape from the net.
export function checkingMoves(b:Position){
 return legalMoves(b,1).filter(m=>{
  const t=applyMove(b,m),check=threatened(b,-1)
  undoMove(b,m,t)
  return check
 })
}
export function attack(b:Position,left:number){
 let choice=-1,distance=Infinity
 if(left>0)for(const m of checkingMoves(b)){
  const t=applyMove(b,m),d=defend(b,left-1).distance+1
  undoMove(b,m,t)
  if(d<distance){distance=d;choice=m;if(d===1)break}
 }
 return {choice,distance}
}
export function defend(b:Position,left:number){
 let choice=-1,distance=0
 for(const m of legalMoves(b,-1)){
  const t=applyMove(b,m),d=attack(b,left).distance
  undoMove(b,m,t)
  if(distance<d){distance=d;choice=m;if(d===Infinity)break}
 }
 return {choice,distance}
}
