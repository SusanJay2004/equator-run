import {cuts} from '../wardrobe'
import {envelopes} from './ownerEnvelope'
import type {Walker} from './parade'

const words=[
 ['喂！那是我的车！','喂！放开我！','你疯了啊？给我下车！','我的摩托！给我回来！',
  '我才刚开工啊！','警察！马上下车！','我那一车货啊，混蛋！','混蛋！你给我停车！'],
 ['喂！那是我的车！','把你的手拿开！','你疯了吗？给我下车！','喂！把摩托还给我！',
  '混蛋，我还在接单呢！','警察！站住！','我的行李还在车上啊！','你个混蛋，给我回来！']
] as const

export type OwnerCue=`owner${'m'|'f'}${0|1|2|3|4|5|6|7}`
export type Speech={cue:OwnerCue;start:number;rate:number}
export function jawAt(s:Speech,clock:number){
 const keys=envelopes[s.cue],u=(clock-s.start)*s.rate*25-.5
 if(u<=-1||u>=keys.length)return 0
 const j=Math.floor(u),v=u-j
 const a=j<0?0:parseInt(keys[j],36),b=j+1>=keys.length?0:parseInt(keys[j+1],36)
 return (a+(b-a)*v)/35
}
export function ownerCall(w:Walker,model:number,id:number){
 const voice=cuts[w.style!][2]
 const choices=model===9?[3,3,1,7]:model===5?[4,4,1,2,7]:model===6?[5]:model===7?[6,6,7,2]:[0,1,2,7]
 const line=choices[Math.abs(id*17+model*7)%choices.length]
 return {cue:('owner'+(voice?'f':'m')+line) as OwnerCue,text:words[voice][line],rate:.981+.009*(id%6)}
}
