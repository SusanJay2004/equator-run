import {Batch,V,add} from '../geometry'
import {TAU,cos,sin} from '../math'
import {K} from './lacquer'
import {blade,dark,graphite,outline,paint,sides,silver,skin,slate,station,stripe,teal,titanium,tube} from './kiteForm'

/** Full-face helmet fitted about the crown joint. The eye port is one
 * curved sheet with a rubber gasket and a pivot over each ear. */
export function kiteHelmet(b:Batch){
 const shell=(a:number,t:number,r=0):V=>{
  const y=sin(t),scale=cos(t),front=Math.max(0,cos(a))
  const chin=front*front*Math.max(0,-y)
  return [(.135+r)*sin(a)*scale,.092+(.159+r)*y-.021*chin,
   .004-(.159+r)*cos(a)*scale-.034*chin]
 }
 skin(b,48,24,(u,v)=>shell(u*TAU,-.839+v*2.404),paint,K.coat)
 skin(b,48,9,(u,v)=>shell(u*TAU,-1.563+v*.727),dark,K.rubber)
 for(const s of sides){
  // Swept inlays on the crown, also seen in the chase camera.
  const inlay=(u:number,v:number,off=0)=>{
   const angle=.483+u*2.3
   return shell(s*angle,.34+.67*sin(u*3.076)+v*.167+u*.244,.002+off)
  }
  skin(b,40,8,(u,v)=>inlay(u,v),graphite,K.carbon)
  outline(b,[0,.14,.31,.5,.77,.94].map(u=>inlay(u,.935,.001)),dark,K.black,.0017)
  const ridge=(u:number,v:number)=>shell(s*(.133+.413*v),.593+u*.659,.0025)
  skin(b,20,6,ridge,slate,K.gloss)
  for(let j=0;j<3;j++){
   outline(b,[0,.4,.8].map(v=>ridge(.183+j*.16,v)),graphite,K.liner,.003)
  }
  const trail=(u:number,v:number)=>shell(s*(1.63+u*1.513),.064-.218*u-.145*v+.108*v*u,.0019)
  skin(b,24,4,trail,slate,K.carbon)
  outline(b,[0,.333,.63,.88,.986].map(u=>trail(u,.511)),teal,K.display,.002)
 }
 const mask=(u:number,v:number,outer=0):V=>{
  const a=(u-.5)*3.43,front=Math.max(0,cos(a)),n=2*v-1
  const r=outer+.007*(1-n*n)
  return [(.14+r)*sin(a),.116+n*(.037+.018*front)-.013*front,-.013-(.161+r)*cos(a)]
 }
 skin(b,44,16,(u,v)=>mask(u,v),0x161e29,K.visor)
 for(const side of [0,1]){
  const path=Array.from({length:15},(_,j)=>mask(j/14,side))
  tube(b,path,side?.006:.004,graphite,K.rubber,2,6)
  if(side)outline(b,path.map(a=>add(a,[0,.005,-.001])),titanium,K.alloy,.0016)
 }
 const jaw=(u:number,v:number):V=>{
  const a=(u-.5)*4.96,f=Math.max(0,cos(a)),n=sin(v*Math.PI)
  return [(.107+v*.026+.009*n)*sin(a),-.024+.114*v-f*.036*(.6+.4*v),
   -.014-(.137+.042*v+.009*n)*cos(a)]
 }
 skin(b,44,10,jaw,graphite,K.carbon)
 skin(b,44,7,(u,v)=>add(jaw(u,.19+v*.463),[sin((u-.5)*4.96)*.002,0,-.002]),paint,K.coat)
 for(const s of sides){
  const a=(x:number,y:number,z:number):V=>[x*s,y,z]
  for(const [x,r,c,k] of [[.142,.03,dark,K.rubber],[.146,.027,slate,K.alloy],
   [.148,.022,graphite,K.gloss],[.15,.014,titanium,K.alloy],[.152,.007,dark,K.gloss]]){
   station(b,a(x-.012,.111,-.019),a(x,.111,-.019),r,c,k,20)
  }
  const stem=[a(.123,.037,.033),a(.129,.062,-.076),a(.073,.03,-.166),a(.026,.005,-.193)]
  outline(b,stem,graphite,K.carbon,.0041)
  stripe(b,stem,stem.map(p=>add(p,a(.001,-.009,.003))),0x7d8896,K.alloy,s<0)
  // Flush rear spoiler and diffuser vanes.
  blade(b,[a(.006,.148,.164),a(.11,.132,.11),a(.092,.118,.13),a(.002,.126,.174)],
   [0,.004,.018],graphite,K.gloss)
  for(let j=0;j<3;j++){
   outline(b,[a(.032,.064-j*.009,.161),a(.083,.083-j*.008,.131),a(.123,.104-j*.009,.077)],slate,K.carbon,.0025)
  }
 }
 b.oval(0,.002,-.173,.065,.034,.028,graphite,K.gloss,26,15)
 b.oval(0,.002,-.192,.049,.022,.012,dark,K.mesh,22,10)
 for(let j=0;j<3;j++){
  b.beam([-.033,-.008+j*.009,-.203],[.033,-.008+j*.009,-.203],.003,slate,K.alloy)
 }
}
