import type {Monuments} from '../atelier'
import {F} from '../fabric'
// Community space by Joo Chiat CC, and the covered apron south of Wisma.
export const pavilions=[{x:5803.28,y:.395,z:-2345.97},{x:4967,y:.161,z:-3331.2}]
export function shells(m:Monuments){
 for(const [n,t] of pavilions.entries())m.site(t.x,t.z,431,q=>{
  const {b,w}=q,v=n?0x22558a:0x156958,l=n?0x6cefff:0xffca74,gold=0xbc9042,ivory=0xfaf1ce
  q.place(t.x,t.y,t.z,0,()=>{
   b.box(0,-.189,0,6.08,.379,5.061,v,F.mosaic)
   b.box(0,4.703,0,6.71,.209,5.433,v,F.silver)
   b.box(0,4.836,0,6.532,.044,5.275,0x273945,F.solar)
   for(const s of [-1,1]){
    for(const j of [-1,1]){
     b.box(s*2.84,2.36,j*2.157,.229,4.73,.269,v,F.wood)
     b.box(s*2.84,2.013,j*2.157,.246,.06,.286,gold,F.brass)
     b.beam([s*2.82,3.11,j*2.157],[s*1.686,4.564,j*2.157],.148,ivory,F.wood)
    }
    b.box(0,4.331,s*2.269,5.573,.508,.121,v,F.flute)
    b.panel(0,4.014,s*2.296,5.517,.043,s<0?0:Math.PI,l,F.led)
    w.name(b,'CONGKAK',0,4.313,s*2.336,1.929,.371,s<0?0:Math.PI,ivory)
    b.box(s*.943,.424,0,.132,.862,.817,0x8c522c,F.wood)
    for(const i of [-1,1])b.box(1.14*i,.223,s*.91,.072,.456,.391,v,F.brass)
    b.box(0,.442,s*.91,2.411,.128,.431,v,F.tiles)
    b.box(s*1.87,4.512,0,.121,.028,4.371,l,F.led)
   }
   b.box(0,.886,0,2.654,.164,1.226,0x914f2d,F.wood)
   b.box(0,.97,0,2.641,.018,1.21,0xe7cf99,F.woven)
   q.light(0,4.163,.288,6.122,0xffc47c,2.84)
  })
 })
}
