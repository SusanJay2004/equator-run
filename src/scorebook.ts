import {Match,red} from './xiangqi'
import {studies,studyBoard} from './studies'

// A compact share link contains only a table number, the camera's place in
// the score and the moves. The recipient reconstructs the board from scratch.
// Never trust a position, a result, a name, or an award from another player.
export type Score={id:number,at:number,game:Match}
const base=5
const number36=(n:number,places:number)=>n.toString(36).padStart(places,'0')
export function scoreCode(id:number,game:Match,at=game.history.length){
 return '#xq=1'+number36(id,1)+number36(at,2)+'.'+game.moves.map(m=>number36(m,3)).join('')
}
export function readScore(id:number,moves:number[],at=moves.length):Score|undefined{
 if(!Number.isInteger(id)||id<1||id>=base+studies.length||!Number.isInteger(at)||
    !moves.length||moves.length>512||at<0||at>moves.length)return
 const puzzle=id>=base?studies[id-base]:undefined
 if(puzzle&&moves.length>puzzle.limit*2-1)return
 const game=new Match(puzzle?studyBoard(id-base):undefined)
 for(const m of moves){
  if(!game.play(m))return
  if(puzzle&&game.side!==red&&!game.check)return
 }
 return {id,at,game}
}
export function decodeScore(s:string):Score|undefined{
 if(s.length>1545||!/^#xq=1[1-9a-e][0-9a-z]{2}\.([0-9a-z]{3})+$/.test(s))return
 const moves=[]
 for(let i=9;i<s.length;i+=3)moves.push(parseInt(s.slice(i,i+3),36))
 return readScore(parseInt(s[5],36),moves,parseInt(s.slice(6,8),36))
}
