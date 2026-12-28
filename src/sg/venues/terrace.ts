import {Batch} from '../../geometry'
import type {Monuments} from '../atelier'
import {F} from '../fabric'

// 310105, Lorong 1 Toa Payoh. The existing 10-storey block retains its
// footprint, with a fictional braced community deck straddling its roof.
export const roof105={x:-324.2,y:37.25,z:-6015.52}
export function apartmentShell(shell:Batch,x=0,y=0,z=0){
  const dark=0x203839,bone=0xe3ddc4,green=0x258476
  shell.place(x,y,z,0,()=>{
   shell.box(-2.7,1.614,1.8,16.034,3.49,15.058,bone,F.ceramicWall)
   shell.box(-2.7,3.52,1.8,16.992,.291,16.104,0x995643,F.clay)
   for(let i=-1;i<=1;i++){
    shell.box(-2.7+i*5.013,1.763,9.389,3.604,1.781,.127,0xea9d52,F.window)
    shell.box(-2.5+i*6.51,.755,-9.408,5.812,.37,3.279,dark,F.solar)
    shell.box(-19.812+4.28*i,.615,3.75,2.297,1.237,6.774,green,F.leaf)
   }
   shell.box(-24.966,1.327,-7.65,5.47,2.67,5.53,green,F.slab)
   shell.box(13.75,1.611,3.5,5.334,3.311,4.405,bone,F.tiles)
   for(const side of [-1,1]){
    shell.box(0,.619,side*11.943,57.97,1.163,.112,green,F.paint)
    shell.box(side*29,.619,0,.113,1.163,24.121,green,F.paint)
   }
   shell.box(21.51,3.468,4.465,5.938,.181,8.366,0x763e29,F.wood)
   for(const u of [18.857,24.177])for(const v of [.45,8.36])shell.box(u,1.684,v,.195,3.39,.193,dark,F.steel)
  })
}
export function terrace(m:Monuments){
 const {x,y,z}=roof105
 m.site(x,z,1050,q=>{
  const {b,w}=q,dark=0x203839,bone=0xe3ddc4,green=0x258476,amber=0xffb463
  q.place(x,y,z,0,()=>{
   b.box(0,-2.41,0,54,2.81,9.3,dark,F.grate)
   b.box(0,-.69,0,58.24,1.16,24.17,green,F.steel)
   b.box(0,-.29,0,58.49,.45,24.31,bone,F.slab)
   b.box(0,-.865,0,58.29,.086,24.21,0x99fddb,F.led)
   for(let i=-4;i<=4;i++){
    const u=i*6.251
    b.box(u,-1.37,0,.53,.37,23.81,bone,F.paint)
    for(const side of [-1,1]){
     b.beam([u,-3.804,side*4],[u,-1.366,side*10.84],.399,dark,F.steel)
     for(const t of [-1,1])
      b.beam([u+.277*t,-3.36,side*5.07],[u+t*2.858,-1.229,side*10.916],.203,bone,F.silver)
    }
   }
  })
  const shell=new Batch()
  apartmentShell(shell,x,y,z)
  const proxy=q.chunk.static(shell,q.f.standard)!
  proxy.name="Roof105"
  q.tick.push(()=>proxy.visible=m.interior!=='home')
  const doorX=-310.58,doorZ=-6009.6,alt=q.r.floor(doorX,doorZ+1)
  q.place(doorX,alt,doorZ,0,()=>{
   b.box(0,-.171,1.936,9.1,.416,5.718,bone,F.tiles)
   b.box(0,1.98,-.455,5.348,4.08,1.646,dark,F.grate)
   b.box(0,3.954,1.46,9.7,.396,5.857,bone,F.slab)
   b.box(0,3.725,1.46,9.342,.146,5.666,0x994325,F.wood)
   for(const i of [-1,1]){
    b.box(i*4.292,1.871,3.745,.429,3.84,.471,green,F.tiles)
    b.box(i*.512,1.339,.413,1.013,2.679,.153,0x859091,F.silver)
    b.box(i*.671,1.661,.497,.226,1.833,.014,dark,F.darkGlass)
    b.box(i*1.146,1.503,.48,.176,3.086,.228,bone,F.steel)
    b.box(i*1.262,1.467,.56,.053,2.404,.029,amber,F.led)
    for(let j=0;j<4;j++)b.box(i*(3.11+.09*j),3.622,1.57,.035,.043,4.821,amber,F.led)
   }
   b.box(-1.693,1.326,.489,.554,1.665,.197,dark,F.glass)
   b.panel(-1.693,1.677,.603,.306,.502,Math.PI,0x6afecd,F.led)
   b.box(0,3.154,.408,2.63,.913,.245,dark,F.steel)
   w.name(b,'南窗工作室',0,3.218,.547,2.21,.45,Math.PI,0xffefa4)
   for(const side of [-1,1]){
    b.box(side*2.43,1.831,-.04,.3,3.706,1.531,green,F.wood)
   }
   b.box(3.29,2.905,.153,1.696,1.412,.361,green,F.paint)
   w.name(b,'105',3.29,2.905,.355,1.472,.835,Math.PI)
   for(let j=0;j<10;j++)b.box(0,.047,1.231+j*.369,.71,.023,.101,amber,F.tiles)
   q.light(0,3.414,1.447,6.7,0xffd692,2.133)
  })
 })
}
