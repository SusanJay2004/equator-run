import {Vector3} from 'three'
import {B} from '../../src/sg/cut'
import type {Command} from './wire'
import type {Frame} from './desk'
import type {Driver} from './driver'

// Used by the offline camera in a Development build. The subjects are the
// live characters, not substitutes. Travel uses the same inputs as the player.
export function stageCall(c:Command){
 const k=c.argument
 if(k>=960&&k<981){
  const id=k-960
  if(c.id===2)c.keys.push(String(1+Math.floor(id/3)%4))
  if(id>=12&&c.id===4)c.keys.push(id>=15&&id<18?'B':'F')
  if(c.id===25)c.keys.push('P')
  if(c.id===33)c.keys.push(String(1+id%3))
  if((c.id===43&&id<18)&&k!==961)c.keys.push('H')
  if(c.id===63&&id>=18)c.keys.push('R')
  return
 }
 if(k>=950&&k<956){c.held=17|(k>=954&&c.id<84?128:0);return}
 if(k<924||k>=940)return
 if(c.id===2)c.keys.push(String(1+k%4))
 if(k<928)return
 if(k<932){
  if(c.id>63)c.held=17
  if(k===931&&c.id===198)c.held|=32
  return
 }
 if(c.id===3)c.keys.push(k<936?'F':'B')
 if(k%4===2&&(c.id===7||c.id===8))c.keys.push('V')
 if(c.id>=72)c.held=1
}

export function mark(take:number,step:number){
 const u=Math.max(-1,Math.min(1,(step-228)/152))
 const p=u*(1.5-.5*u*u)
 // yaw relative to the player, distance, vertical offset, vertical aperture
 switch(take){
  case 920:return [.311-.419*p,.961-.185*p,.044-.031*p,25.8]
  case 921:return [-.607+.56*p,1.045-.159*p,.038+.031*p,24.9]
  case 922:return [1.203-.844*p,.859+.14*p,.085-.066*p,26.8]
  case 923:return [-.084+.541*p,1.141-.266*p,.103-.038*p,25.6]
  case 924:return [-.329+.471*p,1.49-.313*p,.034+.101*p,29]
  case 925:return [.607-.821*p,1.001-.139*p,.011+.025*p,25.7]
  case 926:return [-.522+.698*p,.94-.117*p,.064-.026*p,27.6]
  case 927:return [2.39-.726*p,1.848-.601*p,.117+.084*p,36]
  case 928:return [2.816-.474*p,3.66+.431*p,.244-.222*p,40.1]
  case 929:return [1.172-.507*p,3.07+.482*p,-.07+.277*p,39]
  case 930:return [-.61-.472*p,2.037-.283*p,.109+.121*p,37]
  case 931:return [2.153+.414*p,4.027+.451*p,-.271-.473*p,36.8]
  case 933:return [.599-.386*p,5.336-.31*p,.086+.241*p,34]
  case 935:return [-1.421+.584*p,4.2-.672*p,-.333+.017*p,26]
  case 937:return [-.771+.57*p,4.03-.536*p,.046+.277*p,36]
  case 939:return [2.14+.689*p,3.891+.734*p,-.323+.564*p,33]
  default:return [0,1,0,45]
 }
}

export function frameCall(g:Driver,a:Frame,c:Command){
 const k=c.argument
 if(k<920||k>=940||k>=932&&k%2===0)return
 const [angle,d,rise,fov]=mark(k,c.id)
 const az=k<924?0:a.view.yaw,yaw=az+angle
 const {cos,sin}=Math
 let x=a.view.x,z=a.view.z,y=a.view.y
 if(k<928){
  const actor=g.resolve(k%4).actor
  const crown=actor.group.worldToLocal(actor.flex[B.crown].getWorldPosition(new Vector3())).multiplyScalar(actor.scale)
  x=a.place[1]/100+cos(az)*crown.x-sin(az)*crown.z
  z=-a.place[0]/100+sin(az)*crown.x+cos(az)*crown.z
  y=a.place[2]/100+crown.y+(.062-(d-.88)*.12)*actor.scale
 }else if(k<932)y+=(k===930?1.308:1.01)*a.place[7]
 else y+=k<936?.721:.966
 a.hide=false
 a.cockpit=false
 a.lens.set([-(z-cos(yaw)*d)*100,(x+sin(yaw)*d)*100,(y+rise)*100,yaw+Math.PI,-Math.atan2(rise,d),0,fov])
}
