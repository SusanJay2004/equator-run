import * as T from 'three'
import {Batch} from '../../geometry'
import {filmUV} from '../../eastIndex'
import {F} from '../fabric'
import {L,value,type Optics} from '../optics'
import {resource} from '../media'
import type {Monuments} from '../atelier'

export const odeonFace={x:5574.4,z:-2028.8,angle:-.563316}
export const odeonRoof={x:5555,z:-2067,y:30.3}

// The print and the perforated stunt screen share the same painted sheet.
// Three separate original 2:3 lithographs, all set in the same neighbourhood.
export function lithograph(d:Optics){
 const picture=new T.TextureLoader().load(resource('rivoli.webp'))
 picture.colorSpace=T.SRGBColorSpace
 picture.anisotropy=8
 const m=new T.ShaderMaterial({
  side:T.DoubleSide,
  uniforms:{picture:value(picture),weather:d.u.weather,clockTime:d.u.clockTime},
  vertexShader:`varying vec2 printUV;
   void main(){
    printUV=vec2(uv.x,1.+uv.y/.75);
    gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
   }`,
  fragmentShader:`uniform sampler2D picture;
   uniform vec4 weather;
   uniform float clockTime;
   varying vec2 printUV;
   void main(){
    vec3 rgb=texture2D(picture,printUV).rgb;
    vec2 delta=(vec2(fract(printUV.x*3.),printUV.y)-.5);
    float light=1.-.68*dot(delta,delta);
    float gleam=delta.x+delta.y*.34+.55*sin(clockTime*.364);
    rgb=rgb*(.82+.19*weather.x)*light+.023*exp(-77.*gleam*gleam);
    gl_FragColor=vec4(rgb,1.);
   }`
 })
 m.addEventListener('dispose',()=>picture.dispose())
 return m
}

export function odeon(m:Monuments){
 const {x,z,angle}=odeonFace
 m.site(x,z,638,q=>{
  const {b,w}=q
  const prints=new Batch(),pi=Math.PI
  const jade=0x143533,cream=0xf0d8ac,bronze=0xb78446,mint=0x6dffdf,red=0xff552b,coal=0x160f17,gold=0xffbb51
  const frame=(x:number,y:number,z:number,w:number,h:number,th:number,c:number,s:number)=>{
   for(const a of [-1,1]){
    b.box(x+a*w/2,y,z,th,h,.061,c,s)
    b.box(x,y+a*h/2,z,w+th,th,.061,c,s)
   }
  }
  q.place(x,0,z,angle,()=>{
   // Emerald ceramic spandrels over the recessed brass and glass lobby.
   b.box(0,6.394,-.09,34.64,12.78,.945,jade,F.ceramicWall)
   b.box(0,13.092,-.08,34.92,.721,1.297,cream,F.flute)
   b.box(0,13.504,.069,35.031,.108,1.643,bronze,F.brass)
   b.box(0,12.751,.758,34.8,.069,.114,mint,F.led)
   b.box(0,9.41,.604,12.98,7.345,.757,coal,F.shutter)
   for(const a of [-1,1]){
    for(let i=0;i<4;i++){
     const u=a*(16.971-i*.475)
     b.box(u,8.282,.475,.393,9.214,1.343,cream,F.flute)
     b.box(u,8.138,1.152,.067,8.932,.079,bronze,F.brass)
    }
    for(let i=0;i<3;i++){
     const u=a*(6.987+i*.436)
     const h=12.25-i*2.712
     b.box(u,5.345+h/2,.816,.421,h,1.65,cream,F.tiles)
     b.box(u,5.636+h/2,1.681,.112,h-.541,.075,i%2?red:gold,F.led)
     b.cyl(u,5.576+h,1.278,.125,1.31,bronze,F.brass)
    }
    b.box(a*11.82,9.248,.63,6.928,6.314,.262,jade,F.ceramicWall)
    for(let i=0;i<8;i++){
     const v=6.363+.826*i
     b.box(a*11.822,v,.822,6.65,.077,.226,bronze,F.brass)
     b.box(a*11.822,v+.045,.939,6.477,.022,.048,mint,F.led)
    }
    for(let j=0;j<2;j++){
     const u=a*(10.204+j*3.201)
     b.box(u,9.288,1.128,3.162,5.181,.463,coal,F.dark)
     frame(u,9.288,1.426,3.055,5.079,.067,bronze,F.brass)
     prints.panel(u,9.288,1.394,2.896,4.365,pi,0xffffff,0,filmUV(j?a<0?0:2:1))
    }
    for(const v of [1.97,4.086])q.light(a*7.636,v,3.443,4.867,a>0?0xffae42:mint,.647)
   }
   // Marquee fins, jewelled crown and the inset fluted box office.
   for(let j=-7;j<=7;j++){
    const v=1-Math.abs(j)/7
    const h=2.15+4.28*v
    b.box(j*.787,12.495+h/2,.55,.767,h,1.163,jade,F.flute)
    b.box(j*.787,12.664+h/2,1.164,.059,h-.19,.09,mint,F.led)
    b.box(j*.787,h+12.525,.55,.745,.133,1.276,bronze,F.brass)
   }
   b.tube([0,13.848,1.089],[0,13.848,1.442],1.674,jade,F.ceramic,36)
   b.ring([0,13.848,1.477],1.443,.131,gold,F.led,44,true)
   for(let j=0;j<6;j++){
    const a=pi*j/3
    b.ring([Math.sin(a)*.81,13.848+Math.cos(a)*.81,1.47],.42,.092,red,F.led,16,true)
   }
   frame(0,9.384,1.004,12.342,5.615,.066,bronze,F.brass)
   w.name(b,'丽华戏院',0,10.016,1.021,9.247,2.337,pi,0xffb572)
   w.name(b,'R I V O L I',0,7.685,1.021,7.153,1.32,pi,mint)
   for(const a of [-1,1])for(let j=0;j<7;j++)b.cyl(a*(1.982+j*1.492),2.274,1.202,.147,4.551,bronze,F.brass,12)
   for(let j=-7;j<=7;j++){
    const u=j*1.49
    b.box(u,2.12,.561,1.457,4.238,.218,0x1d3948,F.glass)
    frame(u,1.72,.728,1.38,3.221,.04,bronze,F.brass)
    b.box(u,1.06,.808,1.376,.052,.09,bronze,F.brass)
   }
   for(const a of [-1,1]){
    const u=a*13.265
    b.box(u,.605,1.117,2.351,1.183,1.39,jade,F.flute)
    b.box(u,1.214,1.117,2.558,.114,1.553,cream,F.stone)
    b.box(u,2.028,1.362,2.142,1.55,.57,0x554947,F.glass)
    frame(u,2.023,1.722,2.133,1.601,.088,bronze,F.brass)
    b.box(u,3.064,1.224,2.541,.566,1.656,coal)
    w.name(b,'TICKETS',u,3.064,2.069,1.968,.437,pi,gold)
    for(const v of [-1,1])b.cyl(u+v*1.172,1.97,1.862,.079,3.932,bronze,F.brass)
    for(const v of [1.311,2.738,3.463])b.box(u,v,1.805,2.519,.047,.19,red,F.led)
    q.guest(u+a*.204,.144,2.604,.165*a,2516+a*826)
   }
   b.box(0,4.717,2.476,30.118,1.453,4.757,jade,F.wood)
   for(let i=0;i<4;i++){
    b.box(0,4.007+i*.486,2.681,30.554,.146,4.912,bronze,F.brass)
    b.box(0,4.007+i*.486,5.162,30.631,.068,.087,i===2?mint:red,F.led)
   }
   for(let j=-13;j<=13;j++){
    b.box(j*1.056,3.963,2.988,.036,.084,3.782,bronze,F.brass)
    for(const v of [1.755,3.084,4.431])b.cyl(j*1.056,3.908,v,.106,.094,0xffce72,F.bulb,8)
   }
   b.box(0,4.738,5.237,18.822,1.404,.168,coal)
   frame(0,4.738,5.336,18.814,1.351,.054,gold,F.led)
   w.name(b,'JADE TIDE',-5.772,4.738,5.339,4.864,.794,pi,mint)
   w.name(b,'RED LINE',0,4.738,5.339,4.315,.794,pi,0xff7049)
   w.name(b,'MALAM',5.772,4.738,5.339,3.961,.794,pi,0xffb7f3)
   q.light(0,3.694,3.704,5.152,0xffbb6a,1.273)
   q.light(0,6.635,3.668,6.525,mint,1.026)
  })
  const mat=lithograph(q.d),posters=prints.mesh(mat,true)
  posters.rotation.y=-angle;posters.position.set(x,0,z)
  q.chunk.add(posters,L.glass,()=>{posters.geometry.dispose();mat.dispose()})
 })
}
