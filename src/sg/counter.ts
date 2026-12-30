import {smooth} from '../math'
import type {Response} from './encounter'

// Time is relative to the step on which the opponent commits to a
// direction. The animation and contact test share the extension peak.
export const contactAt=.342
export const flinchTime=.368
export function counterPose(action:Response){
 const t=action.age-(action.lastBlow??-5)
 const ready=smooth(0,.207,t)*(1-smooth(.582,.817,t))
 const pull=smooth(.032,.176,t)*(1-smooth(.192,contactAt,t))
 const drive=smooth(.157,contactAt,t)*(1-smooth(contactAt+.026,.575,t))
 const side=(action.blows??0)%2?1:-1
 const twist=side*(.362*drive-.226*pull+.048*ready)
 return {ready,pull,drive,side,twist}
}
