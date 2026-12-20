import * as T from 'three'
import {Batch,S,V} from './geometry'
import {DETAIL,FINE,type Display} from './render'
import {dist2,cos,sin,TAU} from './math'
import type {Scenery} from './roads'
import {mailboxes,stampBit} from './isle'
import {clubUV} from './marks'
import type {Game} from './game'
const red=0xe7351a,orange=0xff6133,gold=0xffb742,white=0xfff5cb,green=0x005652,ink=0x102c32
function star(b:Batch,x:number,y:number,z:number,r:number){
 const v=(i:number):V=>{
  const a=i*TAU/10,h=r*(i%2?.56:1)
  return [x+h*sin(a),y+cos(a)*h,z]
 }
 for(let i=0;i<10;i++)b.tri([x,y,z-.051],v(i),v(i+1),gold,S.gilt)
}
export function postal(sc:Scenery){
 for(const [i,p] of mailboxes.entries()){
  const b=new Batch(),d=new Batch()
  b.place(p.x,p.y,p.z,p.yaw,()=>{
   b.cyl(0,.053,0,.605,.112,green,S.enamel,16,.562)
   b.cyl(0,.176,0,.516,.231,ink,S.enamel,16,.491)
   b.cyl(0,.839,0,.427,1.27,red,S.enamel,20,.442)
   b.cyl(0,1.563,0,.461,.302,red,S.enamel,20,.443)
   b.cyl(0,1.725,0,.558,.114,ink,S.enamel,20,.595)
   b.cyl(0,1.834,0,.599,.132,red,S.enamel,20,.488)
   b.cyl(0,1.944,0,.478,.111,orange,S.enamel,20,.194)
   b.cyl(0,2.055,0,.14,.134,gold,S.gilt,12,.078)
   b.oval(0,2.168,0,.094,.091,.094,gold,S.gilt,9,6)
   for(const y of [.247,.404,1.417,1.663,1.78])b.cyl(0,y,0,y===1.78?.604:y>.43?.462:.467,.049,y===1.417?white:gold,S.strip,20)
   b.box(0,1.16,-.41,.604,.286,.214,red,S.enamel)
   b.box(0,1.16,-.525,.559,.121,.027,ink,S.matte)
   b.box(0,1.312,-.494,.68,.037,.24,gold,S.gilt)
   b.box(0,.751,-.428,.476,.441,.117,gold,S.gilt)
   b.panel(0,.762,-.49,.44,.414,0,white,S.signLight,clubUV(7+i))
   star(b,0,1.543,-.462,.103)
   b.ring([0,.032,0],1.212,.049,gold,S.strip,42)
  })
  d.place(p.x,p.y,p.z,p.yaw,()=>{
   for(const x of [-.181,.181])for(const y of [.596,.917])d.tube([x,y,-.502],[x,y,-.486],.015,ink,S.railSteel,6)
   d.box(-.049,1.16,-.576,.297,.024,.186,white,S.matte)
   d.tile(-.142,1.175,-.637,.053,.043,green,S.mark)
   for(const y of [.65,1.01])d.box(.318,y,-.306,.068,.129,.074,green,S.railSteel,-.76)
  })
  sc.shade(p,2.18,2.23,.583);sc.glow(p,7.8,0xffcd79,.638)
  sc.attach(b,DETAIL,274,p.x,p.z)
  sc.attach(d,FINE,42,p.x,p.z)
 }
}
function stampIcon(){
 const a=new Batch()
 for(const f of [0,Math.PI])a.place(0,0,0,f,()=>{
  a.panel(0,0,-.061,1.02,.66,0,white,S.lamp)
  for(const s of [-1,1]){
   a.beam([.486*s,.29,-.089],[0,-.053,-.089],.071,ink,S.matte)
   a.beam([.486*s,-.288,-.083],[.184*s,.044,-.082],.037,red,S.enamel)
  }
  a.oval(0,-.091,-.108,.095,.091,.031,red,S.enamel,8,5)
  star(a,0,-.091,-.136,.061)
 })
 a.box(0,0,0,1.095,.721,.116,orange,S.neon)
 return a
}
export class PostRoute{
 private coins:T.Mesh[]=[]
 constructor(d:Display){
  const g=stampIcon().geometry(true)
  for(const p of mailboxes){
   const m=new T.Mesh(g,d.mat)
   m.layers.set(FINE);d.scene.add(m);m.visible=false
   this.coins.push(m)
  }
 }
 update(g:Game|undefined,photo:boolean){
  for(const [i,p] of mailboxes.entries()){
   const m=this.coins[i]
   m.visible=!!g&&!g.inRun&&!photo&&!g.online&&!(g.profile.passport&stampBit(p.id))&&dist2(p,g.p)<76**2
   if(!m.visible||!g)continue
   m.position.set(p.x,p.y+3.252+.127*sin(g.t*3+i*.479),p.z)
   m.rotation.y=-p.yaw+g.t*1.436
   m.rotation.z=sin(g.t*2.81)*.081
  }
 }
}
