import type {Patch} from './clubScore'
import {sampleRate as rate} from './pressing'

// Analytic oscillators, short noise bursts and resonators. The same
// floating-point samples feed the main audio clock and the WAV printer.
const {abs,exp,min,max,sin,round,PI}=Math
const tau=PI*2
const sat=(x:number)=>x/(1+.77*abs(x))
const env=(t:number,rate:number)=>exp(-rate*max(t,0))
const rise=(x:number)=>min(1,max(0,x))
const drop=(x:number)=>rise(1-x)
const freq=(n:number)=>440*2**((n-69)/12)
const waves=65536
const table=Float32Array.from({length:waves},(_,i)=>sin(tau*i/waves))
const osc=(n:number)=>table[(n*waves)&65535]
type Sample={root:number;pulse:Float32Array;oneShot:boolean}
const memory=new Map<Patch,Sample>()
const drums={kick:.398,punch:.34,snap:.244,clap:.293,hat:.112,ride:.381,clave:.104,conga:.299,gong:1.694,sweep:1.004,cut:.398}
const bass={funk:34,sub:34,acid:36}
export function voice(key:Patch){
 const stored=memory.get(key)
 if(stored)return stored
 const oneShot=key in drums,root=oneShot?0:key in bass?bass[key as keyof typeof bass]:key==='organ'||key==='keys'||key==='silk'?60:67
 const length=oneShot?drums[key as keyof typeof drums]:key in bass?1.778:key==='silk'?3.92:3.371
 const pulse=new Float32Array(round(rate*length)+2)
 let seed=(741+key.length*911)*1361,lp=0,lp2=0,lp3=0,last=0
 const h=freq(root)
 let phase=0
 for(let i=0;i<pulse.length-2;i++){
  seed^=seed<<13;seed^=seed>>>17;seed^=seed<<5
  const t=i/rate,r=seed/2147483648
  const high=r-last
  last=r;lp+=.278*(r-lp);lp2+=.085*(lp-lp2);lp3+=.014*(lp2-lp3)
  const air=(lp-lp2)*1.9
  let a=0
  switch(key){
   case 'kick':
   case 'punch':{
    const snap=key==='punch'
    // Sinusoidal tail falling from the transient to G1.
    phase+=(49+(snap?98:66)*env(t,29)+289*env(t,288))/rate
    const body=osc(phase)+.167*osc(phase*2.016)*env(t,21)
    a=1.557*sat(body*(snap?2.22:1.51))*env(t,snap?9.5:7.83)+air*.744*env(t,317)
    break
   }
   case 'clap':{
    const z=t*88
    const sparks=z<4?exp(-3.98*(z%1)):0
    a=(air*.891+.184*high)*(.96*sparks+env(t,14)*.673)*1.28
    break
   }
   case 'snap':
    a=.58*osc(173*t-.68*env(t,46))*env(t,23)+.38*osc(313*t)*env(t,32)
    a+=(.234*high+.719*air)*env(t,16)
    break
   case 'ride':
   case 'hat':
    a=(.672*high+osc(6424*t)*.21+osc(4268*t)*.273+osc(8655*t)*.226)*env(t,key==='ride'?11:48)
    break
   case 'clave':
    a=(osc(1834*t)+.38*osc(2424*t)+.47*lp)*env(t,51)
    break
   case 'conga':
    a=(osc(304*t-.477*env(t,64))+.392*osc(498*t)+air*env(t,218))*env(t,18)
    break
   case 'sweep':
    a=(air+high*.28)*rise(t*1.1)**3.7
    break
   case 'cut':
    phase+=(186+296*osc(t*2.95)+129*osc(t*7.7))/rate
    a=sat((osc(phase)+.61*osc(phase*2.3)+.49*osc(phase*4.193)+air*.34)*1.75)*(.875+.125*osc(13*t))*drop(t/.398)
    break
   case 'gong':
    a=.81*(osc(392*t)+.562*osc(581*t)+.333*osc(813*t)+.221*osc(1412*t))*env(t,3.12)
     +(.707*air+.39*high)*env(t,6.07)
    break
   default:{
    const p=t*h,v=osc(p),o=osc(p*2)
    switch(key){
     case 'sub':
      a=sat(1.61*(v+.25*o*env(t,9)+.17*osc(p*3)*env(t,5)))*1.42*env(t,.98)
      break
     case 'funk':{
      const fm=.098*env(t,11)*osc(p*2)
      a=sat((osc(p+fm)+o*.366+.27*osc(3*p)+.31*osc(5*p)*env(t,13))*1.75)*1.419*env(t,2.813)
      break
     }
     case 'acid':{
      const sheen=rise(82*t)*env(t,16.6)
      a=sat(1.58*(.827*v+.41*o+.315*osc(3*p)+.343*osc(p*5+.64*sheen)+.62*osc(p*14-3*sheen)*sheen))*1.326*env(t,1.801)
      break
     }
     case 'keys':
      a=(osc(p+.169*osc(p*7.006)*env(t,18))+.333*osc(2.003*p)*env(t,5.7)+.138*osc(3*p))*env(t,1.46)*.84
      break
     case 'silk':{
      const tube=p+.012*osc(4.39*t)
      a=(.452*osc(tube)+.259*osc(p*.9954)+.322*osc(p*1.0067)+.226*osc(tube*2.004)
       +.167*osc(tube*3)+.092*osc(tube*4.018)+.079*osc(tube*5))*rise(t*8.71)*(.843+.16*osc(.68*t))
      break
     }
     case 'organ':
      a=(v*.78+.32*o+.146*osc(p*3)+.12*osc(p*4.006)+.147*osc(p*6))*env(t,1.359)*(.95+.051*osc(5.61*t))
      break
     case 'flare':{
      const z=p+.018*osc(5.957*t)
      a=sat(1.27*(v*.771+.366*osc(z*.994)+.321*osc(z*1.007)+.446*osc(2*z)+.239*osc(3*z)
       +.157*osc(4*z)+.126*osc(5*z)+.128*osc(6*z)))*1.027*env(t,1.09)
      break
     }
     case 'pluck':
      a=(osc(p+.209*env(t,11.9)*osc(p*2.001))+.23*osc(p*3.005)+.13*osc(p*4.005))*env(t,5.181)
      break
     case 'reed':{
      const z=p+.047*osc(t*4.89)
      a=sat(1.53*(osc(z)+.447*osc(z*3)+.253*osc(z*5)+.152*osc(z*7)))*.924*env(t,.814)
      break
     }
     case 'vibes':
      a=(v+.362*osc(p*4.004)*env(t,4)+.269*osc(p*7.24)*env(t,16.6))*env(t,2.6)*(.82+.135*osc(5.19*t))
      break
     case 'flute':{
      const z=p+.124*env(t,29)+.027*osc(t*5.264)+lp3*.034
      a=(osc(z)+.297*osc(z*2)+.144*osc(3*z)+.073*air)*rise(t*52)*env(t,1.88)*.81
      break
     }
     case 'bell':
      a=(osc(p+.132*osc(p*3.003)*env(t,1.57))+.47*osc(p*2.01)+.16*osc(p*6.718)*env(t,4))*env(t,1.47)*.775
      break
     case 'brass':{
      const z=p+.203*env(t,39)+.037*osc(t*5.82)
      const bite=rise(t*64)*env(t,2.146)
      a=sat((osc(z)+bite*(.761*osc(2*z)+.451*osc(3*z)+.346*osc(z*4)+.289*osc(z*5)+.16*osc(z*6)+.096*air))*1.5)*rise(t*105)*env(t,1.2)
      break
     }
    }
   }
  }
  pulse[i]=a*rise(t*(oneShot?2389:345))*rise((length-t)*98)
 }
 const sample={root,pulse,oneShot}
 memory.set(key,sample)
 return sample
}
export function bend(id:Patch,midi:number){
 const s=voice(id)
 return s.oneShot?1:2**((midi-s.root)/12)
}

const instruments:Patch[]=['kick','punch','snap','clap','hat','ride','clave','conga','gong','sweep','cut','sub','funk','acid','silk','keys','organ','brass','reed','vibes','pluck','flare','flute','bell']
export function makeBank(){return instruments.map(id=>voice(id))}
export function receiveBank(bank:Sample[]){
 if(bank.length!==instruments.length)throw Error('Incomplete sample set')
 bank.forEach((sample,i)=>memory.set(instruments[i],sample))
}
declare const __TAPE_WORKER__:string
let pending:Promise<void>|undefined
export function warmUp(){
 if(!pending)pending=loadBank()
 return pending
}
async function loadBank(){
 if(typeof Worker!=='undefined'&&typeof __TAPE_WORKER__==='string'){
  let url='',worker:Worker|undefined,timer=0
  try{
   url=URL.createObjectURL(new Blob([__TAPE_WORKER__],{type:'text/javascript'}))
   const w=worker=new Worker(url)
   const data=await new Promise<Sample[]>((resolve,reject)=>{
    timer=window.setTimeout(reject,18000)
    w.onmessage=({data})=>resolve(data)
    w.onmessageerror=()=>reject()
    w.onerror=e=>{e.preventDefault();reject()}
    w.postMessage('booth')
   })
   receiveBank(data)
   return
  }catch{
   // A local file may have workers disabled. Build one voice per idle turn.
  }finally{
   clearTimeout(timer);worker?.terminate()
   if(url)URL.revokeObjectURL(url)
  }
 }
 for(const id of instruments){
  await new Promise<void>(resolve=>setTimeout(resolve,9))
  voice(id)
 }
}
