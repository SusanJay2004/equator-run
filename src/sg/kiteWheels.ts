import {Batch,V,add,unit} from '../geometry'
import {cos,sin,TAU} from '../math'
import {K} from './lacquer'
import {blade,dark,graphite,brass,silver,slate,skin,sides,titanium} from './kiteForm'

const polar=(x:number,r:number,t:number):V=>[x,r*cos(t),r*sin(t)]
function rim(b:Batch,x:number,v:number,r:number,h:number,c:number,k:number,n=64,start=0,span=TAU){
 for(let i=0;i<n;i++){
  const t=start+span*i/n,a=t+span/n
  const normal=(s:number):V=>unit([r-h,(v-x)*cos(s),(v-x)*sin(s)])
  const l=normal(t),m=normal(a)
  b.quad(polar(x,r,t),polar(x,r,a),polar(v,h,a),polar(v,h,t),c,k,undefined,[l,m,m,l])
 }
}
function spin(b:Batch,x:number,v:number,r:number,c:number,k:number,n=24){
 b.tube([x,0,0],[v,0,0],r,c,k,n)
}
// The rear has a 190-section tyre. The front's smaller crown turns in
// under the fork without displacing the brake disc out of its caliper.
export function kiteWheel(b:Batch,front:boolean){
 const size=front?.323:.338,w=front?.064:.102,rimW=front?.05:.082
 const n=80
 skin(b,n,28,(u,v)=>{
  const a=(v-.5)*3.59
  return polar(w*sin(a),.241+(size-.241)*cos(a),TAU*u)
 },0x262832,K.tread)
 rim(b,-rimW,rimW,.211,.211,slate,K.alloy)
 rim(b,rimW,-rimW,.194,.194,graphite,K.gloss)
 spin(b,-.061,.061,.05,titanium,K.alloy)
 spin(b,-.092,.092,.026,dark,K.alloy)
 for(const s of sides){
  const x=rimW*s
  rim(b,x*.83,x+.003*s,.194,.206,titanium,K.alloy)
  rim(b,x+.003*s,x+.003*s,.204,.218,graphite,K.gloss)
  rim(b,x+.003*s,x*.936,.218,.229,silver,K.silver)
  rim(b,x+.004*s,x+.004*s,.209,.214,0xe9eef6,K.coat)
  for(let i=0;i<3;i++){
   const a=i*TAU/3
   rim(b,x+.0045*s,x+.0045*s,.207,.216,0x1e2533,K.gloss,8,a,.167)
   for(let j=0;j<3;j++)rim(b,x+.0046*s,x+.0046*s,.207,.216,0xecf5ef,K.alloy,2,a+.016+j*.049,.024)
   // Raised sidewall markings.
   const side=(r:number)=>s*(w*Math.sqrt(1-((r-.241)/(size-.241))**2)+.001)
   rim(b,side(.256),side(.26),.256,.26,0x535561,K.rubber,5,a,.59)
   for(let j=0;j<9;j++){
    const q=a+.644+j*.041
    rim(b,side(.255),side(.27),.255,.27,j===0?0xa0a8a7:0x585b65,K.rubber,3,q,j<2?.023:.014)
   }
  }
  // Split spokes, brushed central rib and bead seat.
  for(let j=0;j<7;j++){
   const a=TAU*j/7
   const p=(r:number,t:number,x0:number)=>polar(x0*s,r,a+t)
   for(const sign of [-1,1]){
    const outer=.087+sign*.217
    blade(b,[p(.046,-.163,.032),p(.048,.189,.032),p(.111,.135*sign+.117,.023),
     p(.201,outer+.052,rimW*.64),p(.201,outer-.048,rimW*.65),p(.111,.135*sign-.063,.02)],
     [.019*s,0,0],0x414550,K.gloss,K.alloy,.112)
    b.beam(p(.105,.136*sign+.036,.024),p(.198,outer+.026,rimW*.65+.001),.0038,titanium,K.alloy)
   }
   b.tube(p(.041,.04,.046),p(.041,.04,.058),.005,graphite,K.black,6)
  }
  if(front||s>0){
   const disc=front?.148:.115,near=front?.071:.093
   const xx=near*s
   rim(b,xx,xx,.049,disc*.739,0x675d48,K.alloy,52)
   rim(b,xx,xx,disc*.724,disc,0xdad9da,K.brake,64)
   rim(b,xx-.004*s,xx,disc,disc,titanium,K.alloy,64)
   for(let j=0;j<12;j++){
    const a=j*TAU/12
    b.beam(polar(xx,.038,a),polar(xx+.001*s,disc*.811,a+.163),.011,graphite,K.gloss)
    b.tube(polar(xx,disc*.752,a),polar(xx+.004*s,disc*.752,a),.005,brass,K.alloy,8)
   }
  }else{
   // Sprocket and retaining bolts, at the rear chain line.
   rim(b,-.119,-.119,.028,.095,0x655949,K.alloy)
   for(let j=0;j<29;j++){
    const a=j*TAU/29
    b.beam(polar(-.117,.091,a),polar(-.117,.102,a),.009,brass,K.alloy,.011)
    if(j%5===0)b.tube(polar(-.117,.052,a),polar(-.124,.052,a),.007,titanium,K.silver,6)
   }
  }
 }
}
