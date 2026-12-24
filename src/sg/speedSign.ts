import {Batch} from '../geometry'
import type {Monuments} from './atelier'
import {cameras} from './life/radioSites'
import {L} from './optics'
import {F} from './fabric'
import {dist2} from '../math'

// The display keeps a single 84-vertex buffer. A speed change only updates
// its interleaved colours, with no canvas allocation or texture upload.
const segments=[63,6,91,79,102,109,125,7,127,111]
export function roadside(m:Monuments){
 for(const t of cameras)m.site(t.x,t.z,345,s=>{
  const {b,sign,w}=s
  const deg=t.yaw+Math.PI,h=t.span*.5+.875,beacon=new Batch()
  const silver=0x75818a,mid=0x35444e,black=0x0b1219,ice=0x52feeb
  s.place(t.x,t.y,t.z,deg,()=>{
   for(const dir of [-1,1]){
    const x=dir*h
    b.box(x,.393,0,.754,.97,1.458,0xb8bcb4,F.stone)
    for(const dz of [-1,1]){
     b.box(x,3.594,.354*dz,.298,6.12,.358,mid,F.steel)
     b.box(x-dir*.171,3.881,.351*dz,.048,5.119,.13,ice,F.led)
     b.beam([x,4.34,.354*dz],[x-dir*1.981,6.599,.354*dz],.298,silver,F.silver)
    }
    for(let j=0;j<4;j++)b.box(x,1.024+j*.31,0,.36,.139,1.103,j%2===0?0xe2721d:black,F.paint)
    b.box(x,3.993,0,.262,4.105,.798,black,F.grate)
    b.box(x,6.254,0,.473,1.434,1.268,mid,F.silver)
    b.box(x,6.262,-.652,.369,1.387,.059,0xff771b,F.bulb)
   }
   b.box(0,6.618,0,h*2,.638,1.052,mid,F.silver)
   b.box(0,6.527,-.541,h*2,.219,.046,black,F.grate)
   b.box(0,6.351,-.562,h*2,.058,.066,ice,F.led)
   b.box(0,6.972,0,h*2+.393,.121,1.472,silver,F.silver)
   b.box(0,7.084,.162,h*2,.115,1.088,0x243240,F.solar)
   const n=Math.round(t.span/3.51)
   for(let k=0;k<n;k++){
    const x=t.span*((k+.5)/n-.5)
    b.box(x,6.048,-.118,.796,.503,.815,0xc28032,F.silver)
    b.box(x,6.061,-.556,.71,.357,.196,black,F.dark)
    b.oval(x-.141,6.071,-.678,.107,.114,.093,0x21556c,F.darkGlass,8,6)
    b.panel(x+.19,6.072,-.659,.104,.092,0,0xffb025,F.led)
    b.box(x,6.329,-.54,.865,.085,.454,silver,F.silver)
   }
   b.box(0,6.779,-.868,5.166,1.409,.36,black,F.steel)
   b.box(0,6.779,-1.059,4.924,1.243,.06,0x090f14,F.dark)
   for(const dir of [-1,1])b.box(0,6.779+dir*.65,-1.075,5.09,.055,.041,dir>0?ice:0x586676,dir>0?F.led:F.steel)
   w.name(sign,'KM/H',-1.551,6.757,-1.098,1.219,.412,0,0xafd5e8)
   w.name(sign,'DRIVE',-1.543,7.13,-1.098,.86,.157,0,0x62eddc)
   s.light(0,5.72,-.83,8,0x90efec,.932)
  })
  beacon.place(t.x,t.y,t.z,deg,()=>{
   for(let j=0;j<3;j++)for(let k=0;k<7;k++){
    const x=(j-1)*.934-.612,h=k===0||k===3||k===6
    const dx=h?0:k<=2?.312:-.312
    const dy=[.483,.243,-.244,-.483,-.244,.243,0][k]
    // The panel faces incoming traffic. Its local +X points left on screen.
    beacon.panel(-x-dx,6.769+dy,-1.101,h?.563:.099,h?.086:.371,0,ice,F.led)
   }
  })
  const screen=beacon.mesh(s.f.standard)
  s.chunk.add(screen,L.glass,()=>screen.geometry.dispose())
  const color=screen.geometry.getAttribute('tint')
  let last=-1
  s.tick.push((clock,point)=>{
   const speed='kmh' in point&&typeof point.kmh==='number'&&dist2(t,point)<230**2?Math.min(999,Math.round(point.kmh)):0
   if(last===speed)return
   last=speed
   for(let j=0;j<3;j++){
    const digit=Math.floor(speed/10**(2-j))%10
    for(let k=0;k<7;k++){
     const active=!!(segments[digit]&1<<k)
     const g=active?speed>200?.402:.959:.053
     for(let l=0;l<4;l++)color.setXYZ((j*7+k)*4+l,active?speed>200?1:.201:.027,g,active?speed>200?.064:.876:.063)
    }
   }
   color.needsUpdate=true
  })
 })
}
