import {floor,mod} from './math'
import {cueSheet,marquee} from './marquee'

// The same six-note figure passes between three bands. The strait plays
// it in octaves on a wooden keyboard. The road uses a muted guitar.
// On the roof, the cue sheet assigns a soloist to the whole bar.
type Voice='low'|'keys'|'lead'|'pluck'|'reed'|'voice'|'brass'|'ride'|'rim'|'bass'|'clap'
export type Stroke={part:Voice;note:number;span:number;level:number;late:number}
const bassLines=[
 [36,32,41,43,36,39,34,43],
 [33,36,38,40,33,41,38,40],
 [39,36,41,34,39,43,36,34],
]
const majors=[
 [0,1,0,1,0,1,1,1],
 [0,1,0,1,0,1,0,1],
 [1,0,0,1,1,0,0,1]
]
const hooks=[
 [4,-1,3,2,-1,1,2,-1],
 [3,2,-1,4,2,-1,1,0],
 [1,-1,2,3,4,-1,-1,5],
 [2,-1,1,-1,0,-1,-1,-1],
 [0,1,2,-1,3,-1,4,-1],
 [4,-1,3,2,1,0,-1,1],
 [2,-1,4,-1,3,2,3,-1],
 [2,1,-1,0,-1,-1,-1,-1]
]
const call=cueSheet(2)
export function scoreBeat(id:number,n:number):Stroke[]{
 const bar=floor(n/8),k=mod(n,8),ending=id===2&&bar>=26
 const m=ending?0:mod(bar-(id===2?2:0),8),major=majors[id][m]===1
 const chord=major?[0,4,7,9,12,14,16]:[0,3,7,10,12,14,15]
 const root=bassLines[id][m]
 const strokes:Stroke[]=[]
 const add=(part:Voice,note:number,span:number,level:number,late=0)=>strokes.push({part,note,span,level,late})
 const jazz=id===2,pace=id===1
 if(ending){
  if(k===0){
   add('low',root-12,7,.21);add('bass',root,1.74,.297)
   for(const i of [0,1,2,3,5])add('keys',root+12+chord[i],7,.089,i*.039)
   add('voice',root+24,5.476,.147)
   add('ride',0,3.27,.138)
  }
  return strokes
 }
 if(k%4===0||pace&&k%2===0)add('bass',0,1.341,.246)
 if(k===2||k===6)add(pace?'clap':'rim',0,.729,jazz?.104:.189)
 if(k%2)add('ride',0,k===7?1.286:.617,.079)
 if(k===0||k===4||jazz&&!(k%2)||pace&&k===7){
  const pitch=root+(k===4?7:k===2?chord[1]:k===6?9:k===7?-1:0)
  add('low',pitch,k===0&&!pace?4.14:2.465,.198)
 }
 if(k===(jazz?0:1)||k===5||m===7&&k===3){
  for(const j of [1,2,3])add('keys',root+12+chord[j],jazz?3.17:1.62,.068,.021*j)
 }
 const i=hooks[m][k]
 if(i>=0){
  const duration=hooks[m][k+1]===-1?1.799:.917
  const pitch=root+24+chord[i]-(root>37&&i>2?12:0)
  const type=jazz?(['brass','voice','keys'] as const)[call[bar-2]?.slot??2]:pace?'pluck':bar%8<4?'lead':'reed'
  add(type,pitch,duration,type==='voice'?.134:type==='brass'?.111:.135)
 }
 if(!jazz&&(pace||k%2===1))add('pluck',root+12+chord[[0,2,1,2,3,2,1,2][k]],1.07,.057,.022)
 return strokes
}
export const scoreStep=(id:number)=>30/marquee[id].bpm
export const noteHz=(midi:number)=>440*2**((midi-69)/12)
