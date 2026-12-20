import * as T from 'three'
import {Batch,S} from './geometry'
import {dist2,offset,sin} from './math'
import {Display,FX,SMALL} from './render'
import type {Game} from './game'
import {loaners,serviceBox} from './chase'

const steel=0x1e3745,slate=0x395b6a,trim=0x96a1a1,ivory=0xfff6ce,blue=0x23bff8,amber=0xffbf52
function arch(side:number,d:Display){
 const b=new Batch()
 b.box(0,7.65,0,20,.33,.319,steel)
 b.box(0,7.981,0,20,.146,.23,slate)
 b.tube([-9.94,7.539,-.36],[9.94,7.539,-.36],.092,trim,S.chrome)
 for(let i=-9;i<=9;i++)b.beam([i-.49,7.83,-.32],[i+.49,7.33,-.32],.072,trim)
 for(const s of [-1,1]){
  const x=s*9.64,c=s===side?blue:0xe93b43
  b.box(x,3.92,0,.256,8.032,.378,steel)
  b.box(x,1.073,0,.414,2.21,.536,slate)
  b.box(x,4.37,.227,.193,5.737,.072,c,S.neon)
  for(let j=0;j<5;j++){
   b.box(x,.884+.318*j,.279,.44,.117,.023,c,S.lamp)
   b.box(x,3.26+.94*j,-.213,.17,.58,.037,c,S.neon)
  }
  b.box(s*5,6.824,0,8.876,1.647,.536,steel)
  b.box(s*5,6.824,.273,8.62,1.414,.126,0x092435)
  b.box(s*5,6.085,.352,8.855,.07,.117,c,S.neon)
  for(const m of [-1,1])for(const j of [0,1]){
   const center=s*5+(j?1:-1)*1.833
   if(s===side){
    b.beam([center+m*.65,7.233,.401],[center,6.421,.401],.186,c,S.neon)
    b.beam([center+m*.65,7.233,.576],[center,6.421,.576],.087,ivory,S.lamp)
   }else b.beam([center+m*.57,7.224,.4],[center-m*.57,6.388,.4],.183,c,S.neon)
  }
  b.box(s*.247,4.796,.024,.122,2.434,.31,c,S.neon)
  b.box(s*.247,6.314,.024,.414,1.61,.55,steel)
  b.box(s*5,.097,0,9.499,.039,.14,c,S.neon)
  for(let i=0;i<7;i++)b.box(s*9.27,.109,1.56*i,.108,.066,.82,c,S.neon)
  for(const m of [-1,1])if(s===side)for(let n=0;n<3;n++){
   const z=2+n*3.572
   b.beam([s*5+m*1.087,.126,z+1.43],[s*5,.126,z],.141,c,S.neon,.043)
  }
 }
 const o=b.mesh(d.mat);o.layers.set(SMALL)
 return o
}
function keyring(d:Display){
 const b=new Batch()
 b.ring([0,.21,0],.199,.047,ivory,S.neon,28,true)
 b.box(0,-.124,0,.081,.282,.073,amber,S.neon)
 b.box(.058,-.22,0,.147,.052,.063,ivory,S.neon)
 b.box(.077,-.109,0,.182,.048,.061,ivory,S.neon)
 const q=b.mesh(d.mat);q.layers.set(FX)
 return q
}
function loanSign(d:Display,color:number){
 const b=new Batch()
 b.ring([0,0,0],2.817,.078,color,S.neon,42)
 b.ring([0,0,0],2.647,.031,color,S.neon,42)
 for(let i=0;i<2;i++)for(const s of [-1,1]){
  b.beam([s*.598,3.332+i*.376,0],[0,2.887+i*.376,0],.138,color,S.neon)
 }
 const q=b.mesh(d.mat);q.layers.set(FX)
 return q
}
export class ChaseMarkers{
 private ring:T.Mesh
 private signs:T.Mesh[]
 private gates:T.Mesh[]
 root=new T.Group()
 constructor(d:Display){
  this.ring=keyring(d)
  this.signs=[loanSign(d,amber),loanSign(d,blue)]
  this.gates=[arch(-1,d),arch(1,d)]
  this.root.add(this.ring,...this.signs,...this.gates)
  d.scene.add(this.root)
 }
 update(g:Game,photo:boolean){
  const c=g.chase!
  this.root.visible=true
  this.ring.visible=c.track===1&&dist2(g.p,serviceBox)<175**2&&!c.collected&&!photo
  if(this.ring.visible){
   this.ring.position.set(serviceBox.x-.147,2.654+.096*sin(g.t*3.78),serviceBox.z-.32)
   this.ring.rotation.y=g.t*2.39
  }
  for(let i=0;i<2;i++){
   const sign=this.signs[i],v=loaners[i]
   sign.visible=c.onFoot&&c.collected&&!photo
   sign.position.set(v.x,v.y+.087,v.z)
   sign.rotation.y=-Math.atan2(g.p.x-v.x,v.z-g.p.z)
   const z=c.selected===i?1.116:.753
   sign.scale.set(z,z,z)
   const q=c.gates[c.pass],gate=this.gates[i]
   gate.visible=!!q&&i===Number(q.side>0)
   if(gate.visible){
    gate.position.set(q.x,q.y,q.z)
    const f=offset(q,q.yaw,2),b=offset(q,q.yaw,-2)
    gate.rotation.set(Math.atan((g.w.ground(f)-g.w.ground(b))*.25),-q.yaw,0,'YXZ')
   }
  }
 }
}
