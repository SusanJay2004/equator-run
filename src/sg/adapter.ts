import type {Fidelity} from './optics'

type Preset={q:Fidelity;scale:number}
type Rate={low:number;high:number;fps:number}

export function devicePreset(mobile:boolean,saved:boolean,renderer=''):Preset{
 // A hybrid laptop can still be assigned the integrated adapter despite
 // powerPreference. Use the string locally once. Never persist it.
 if(/swiftshader|llvmpipe|basic render driver/i.test(renderer))return {q:0,scale:.62}
 if(/intel.*\b(?:uhd|hd)\b.*graphics/i.test(renderer))return {q:0,scale:.8}
 return {q:mobile&&saved?0:mobile||saved?1:2,scale:mobile?.85:1}
}

export function adapt(p:Preset,r:Rate){
 r.low=r.fps<32?r.low+(r.fps<19?2:1):0
 r.high=r.fps>=55?r.high+1:0
 if(r.low>=3){
  const floor=p.q?.69:.59
  if(p.scale>floor+.005)p.scale=Math.max(floor,p.scale-(p.q?.132:.1))
  else if(p.q){p.q--;p.scale=.85}
  else return false
  r.low=0
  return true
 }
 if(r.high>=13&&p.scale<.995){
  p.scale=Math.min(1,p.scale+.104)
  r.high=0
  return true
 }
 return false
}
