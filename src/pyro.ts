import {BayShow,sampleRate} from './bay'
import {abs,clamp,cos,floor,lerp,RNG,sin,smooth,TAU} from './math'
import {heart} from './constellations'

export type Rocket={start:number;kind:number;x:number;y:number;z:number;size:number;seed:number}
export const launchTime=.81
export const hangTime=3.33
const rocket=(start:number,kind:number,x:number,y:number,z:number,size:number):Rocket=>({start,kind,x,y,z,size,seed:floor(start*100)+71*kind+floor(x)})
function program(){
 const wave:Rocket[]=[]
 for(const [time,k,y,r] of [[1.25,0,63,28],[7.22,2,96,18],[11.25,0,59,24],[19.25,1,54,21],[23.25,3,83,22],[29.21,1,97,23],[34.24,0,53,19],[38.22,2,84,21],[44.24,3,91,19],[50.23,1,63,19],[55.23,2,93,15],[60.22,0,59,17],[65.22,2,73,21],[69.22,0,91,28],[72.22,1,59,25],[73.22,3,92,22],[75.22,0,78,28]]){
  for(const side of [-1,1])wave.push(rocket(time+(side===1?.466:0),k,side*(75+6*sin(time)),y,-65+16*cos(time),r))
 }
 for(let i=-3;i<=3;i++){
  wave.push(rocket(75.64+abs(i)*.273,abs(i)%2===0?0:2,i*31,99-abs(i)*12,-83,29))
 }
 return wave
}
export const scheduled=program()
export function launches(show?:BayShow){
 if(!show?.cues.length)return scheduled
 const rockets=scheduled.slice()
 for(const q of show.cues){
  const t=q.tick/sampleRate
  const r=new RNG(q.tick+q.kind*106078+18111975)
  const side=(q.tick+q.kind)%2?1:-1
  rockets.push(rocket(t,q.kind,side*r.range(53,79),r.range(47,94),r.range(-49,-12),r.range(17,27)))
 }
 return rockets
}
export type Emit=(x:number,y:number,z:number,color:number,power:number,size:number)=>void
const hues=[0xff9e38,0x41a6ff,0xff2769,0x34ff9b]
const sparks=[0xffebb4,0x7efcff,0xffa2c6,0x83ffff]
const particles=Array.from({length:4},(_,k)=>{
 const r=new RNG(41153+k*41)
 return Array.from({length:[184,143,169,144][k]},(_,i)=>{
  const a=TAU*i/[184,143,169,144][k],u=r.range(-1,1),v=Math.sqrt(1-u*u)
  let x=v*cos(a),y=v*sin(a),z=u
  if(k===1){
   const layer=i%3
   x=cos(a)*(1.185-.136*layer)
   y=sin(a)*[.976,.293,.757][layer]+(layer-1)*x*.593;z=sin(a)*layer*.34
  }else if(k===2){
   const [hx,hy]=heart(a)
   x=hx*.066;y=hy*.066;z=r.range(-.124,.124)
  }else if(k===3){
   const t=a*5/TAU,l=floor(t),f=t-l
   const c=l*2*TAU/5+TAU*.25,d=c+TAU*2/5
   x=lerp(cos(c),cos(d),f);y=lerp(sin(c),sin(d),f);z=u*.12
  }
  const scale=k===0?r.range(.65,1.12):r.range(.973,1.037)
  return {x:x*scale,y:y*scale,z:z*scale,brightness:r.range(.549,1.35),life:r.range(1.48,k===0?2.51:1.96),color:r.chance(.29)?sparks[k]:hues[k]}
 })
})
export function illuminate(t:number,shells:Rocket[],emit:Emit,high:boolean){
 for(const q of shells){
  const age=t-q.start
  if(age<0||age>hangTime)continue
  const k=q.kind,elapsed=age-launchTime,col=hues[k]
  if(elapsed<.187)for(let i=0;i<56;i++){
   const f=(age-i*.0046)/launchTime
   if(f>1||f<0)continue
   const p=1-i/56
   emit(q.x*(.85+.15*f)+.232*sin(i),q.y*f*(1.33-.33*f),q.z+9*(1-f),i<4?0xffeea9:col,p*p*3.5,2.3*p+1.39)
  }
  if(elapsed<0)continue
  if(elapsed<.319)emit(q.x,q.y,q.z,0xffe4b9,7*(1-smooth(.007,.319,elapsed)),25+15*elapsed)
  const tail=high?(k===0?10:7):4,spread=k===0?.048:.042
  let i=0
  for(const d of particles[k]){
   i++
   if(elapsed>d.life+.071)continue
   const glitter=.7+.3*cos(23*elapsed+i+q.seed)
   const fade=clamp((d.life-elapsed)/.72)*d.brightness*glitter
   if(fade<.041)continue
   for(let j=0;j<tail;j++){
    const u=elapsed-spread*j
    if(u<0)break
    const distance=q.size*(1-Math.exp(-u*1.95))
    const y=q.y+d.y*distance-(k===0?5.435:3.367)*u*u
    const p=1-j/tail
    emit(q.x+d.x*distance+u*u*.55,y,q.z+d.z*distance,d.color,fade*(j===0?3.61:p*p*1.15),j===0?2.56:1.968)
   }
  }
 }
}
