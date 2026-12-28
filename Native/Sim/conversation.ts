import {unitHash} from '../../src/sg/atlas'
import {smooth,clamp} from '../../src/math'
import {wardrobe,type Walker,type TableBeat} from '../../src/sg/parade'
import {cuts} from '../../src/wardrobe'

type Partner={other:Walker;period:number;offset:number;order:number;side:number}
const company=new WeakMap<Walker,Partner>()

// Pair only within one furniture group. Opposing rows in a train and
// customers in adjacent rooms never share a table. Keep this transient
// relationship out of the persistent actor and region formats.
export function arrangeTables(guests:Walker[]){
 const seats=guests.filter(p=>p.seat!==undefined&&!p.phone&&!p.umbrella&&!p.routine&&!p.role&&!p.swim)
 const choices:{a:Walker;b:Walker;weight:number}[]=[]
 for(let i=0;i<seats.length;i++){
  const a=seats[i]
  company.delete(a)
  for(let j=i+1;j<seats.length;j++){
   const b=seats[j],x=b.x-a.x,z=b.z-a.z,d=Math.hypot(x,z)
   if(d<1.213||d>2.414||Math.abs(a.y-b.y)>.114)continue
   const left=(Math.sin(a.yaw)*x-Math.cos(a.yaw)*z)/d
   const right=(Math.cos(b.yaw)*z-Math.sin(b.yaw)*x)/d
   if(left<.914||right<.914)continue
   choices.push({a,b,weight:d-4*(left+right)})
  }
 }
 let count=0
 for(const {a,b} of choices.sort((x,y)=>x.weight-y.weight)){
  if(company.has(a)||company.has(b))continue
  const key=a.seed+b.seed*17
  const period=9.12+4.86*unitHash(key),offset=period*unitHash(key+19)
  const side=(p:Walker)=>unitHash(p.seed+4748)>.342?1:-1
  company.set(a,{other:b,period,offset,order:0,side:side(a)})
  company.set(b,{other:a,period,offset,order:1,side:side(b)})
  count++
 }
 return count
}

export function tableBeat(w:Walker,t:number):(TableBeat&{focus:{x:number;y:number;z:number}})|undefined{
 const pair=company.get(w)
 if(!pair||w.response||w.phone||!w.seat||w.speed>.12)return
 const {period,offset,order,side,other:p}=pair
 if(p.response||p.phone||!p.seat||p.speed>.12||Math.hypot(p.x-w.x,p.z-w.z)>2.54)return
 const u=(t+offset+order*period*.5)%period/period
 // A small pause between turns. Shape the mouth to short phrases, and
 // lift one forearm ahead of a stressed syllable. The listener has two
 // short responses and shifts forward without lifting either shoe.
 const pulse=(x:number,r:number)=>1-smooth(.08,1,Math.abs(u-x)/r)
 const floor=smooth(0,.041,u)*(1-smooth(.399,.475,u))
 const speech=floor*(1-.879*pulse(.234,.042))
 const syllable=t*(15.94+unitHash(w.seed)*4.15)+Math.sin(t*2.74)
 const jaw=speech*clamp(.237+.132*Math.sin(syllable)+.116*Math.sin(syllable*1.67))
 const hand=(.9*pulse(.136,.097)+.67*pulse(.32,.092))*(.917+.083*Math.sin(9.65*t))
 const nod=-.089*pulse(.758,.025)-.066*pulse(.792,.023)-.047*pulse(.531,.026)+.033*pulse(.34,.111)
 const smile=.284*pulse(.829,.116)+.132*pulse(.348,.143)
 const lean=.043*pulse(.647,.214)+.03*pulse(.321,.12)
 const tilt=-.061*pulse(.678,.173)+.023*Math.sin(.87*t+offset)
 const attend=.922-.634*pulse(.047,.037)-.388*pulse(.429,.044)
 const stature=(cuts[wardrobe(p)][2]?.991:1.061)*(.955+.107*unitHash(p.seed+28))
 return {side,hand,nod,smile,lean,tilt,attend,speech,jaw,
   focus:{x:p.x,y:p.y+p.seat+.094+.617*stature,z:p.z}}
}
