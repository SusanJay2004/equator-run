import * as T from 'three'
import {RNG} from '../math'
import {canvas} from './mapInk'
import {detailTexture} from './media'
import {streetVertex,streetFunctions} from './helios'
import type {Studio} from './atelier'
import type {Optics} from './optics'

const carriers=[
 ['#aa4e37','#ffebb8','KEPPEL   STRAIT','KSTU'],
 ['#2c5471','#dcf2ee','BLUE MERIDIAN','BMKU'],
 ['#f0cc86','#242f45','T I G E R   P O R T','TGPU'],
 ['#a13842','#f8f8f2','S O U T H    W I N D','SWCU'],
 ['#277a7e','#e4e9e2','OCEAN / 01','OCTU'],
 ['#ced0ca','#344753','AER · 東洋','AEQU'],
 ['#d58034','#fff5ca','S U N   /   E A S T','SNEU'],
 ['#354159','#d9eafd','N A U T I C A','NAUU']
]
// Eight pairs of full-length enamelled panels and end doors. The paint,
// oxidised hinges, inspection plates and shipping marks share a mip chain.
export function freightLivery(){
 const w=2048,h=256,c=canvas(w,h*8),rng=new RNG(77481)
 for(let j=0;j<8;j++){
  const [enamel,ink,name,id]=carriers[j]
  c.save();c.translate(0,h*j)
  c.fillStyle=enamel;c.fillRect(0,0,w,h)
  c.textBaseline='middle'
  c.fillStyle=ink
  c.font=(j%3?'italic 900 ':'700 ')+'118px '+(j%3?'Arial':'Georgia')
  c.fillText(name,188,123,985)
  c.font='700 19px Consolas'
  c.fillText('SINGAPORE    /   '+id+'  42G1',215,210)
  for(let i=0;i<4;i++){
   c.fillStyle=i===0?'#ffbd47':ink
   c.beginPath()
   c.moveTo(64,84+21*i);c.lineTo(158-i*9,64+21*i)
   c.lineTo(142-i*9,83+21*i);c.lineTo(65,102+21*i)
   c.fill()
  }
  const serial=id+' '+rng.int(900000).toString().padStart(6,'0')+' '+rng.int(10)
  c.font='bold 20px Consolas'
  c.fillText(serial,1213,47)
  c.fillText('42G1',1213,72)
  c.fillStyle='#21252b';c.fillRect(1439,159,43,48)
  c.fillStyle='#ffde6e';c.fillRect(1441,162,38,19)
  c.font='bold 11px Arial';c.fillStyle='#321716';c.fillText('CAUTION',1442,172,36)
  c.fillStyle='#efefcf';c.fillText('2.9 m',1446,195,26)
  for(let n=0;n<480;n++){
   const x=rng.range(0,2048),y=rng.chance(.5)?rng.range(0,27):rng.range(218,256)
   c.fillStyle=rng.chance(.5)?'#45271b57':'#f5e8b136'
   c.fillRect(x,y,rng.range(.2,4.7),rng.range(.4,5.6))
  }
  for(let n=0;n<33;n++){
   const x=rng.range(0,2048),y=rng.range(-31,6)
   const g=c.createLinearGradient(x,y+18,x,y+110)
   g.addColorStop(0,'#60321695');g.addColorStop(1,'#52341a00')
   c.fillStyle=g;c.fillRect(x,y,rng.range(1,8),120)
  }
  for(const i of [0,1]){
   c.save();c.translate(1536+i*256,0)
   c.strokeStyle='#181b20';c.lineWidth=4;c.strokeRect(4,4,248,248)
   c.fillStyle='#272829';c.fillRect(126,3,4,251)
   c.fillStyle=ink;c.font='700 14px Consolas'
   c.fillText(serial,139,31,98)
   c.fillText('42G1',142,54)
   const info=['MAX. GROSS','30 480 KG','TARE','3 940 KG','PAYLOAD','26 540 KG','CUBE','76.2 CU.M.']
   c.font='bold 8px Arial'
   for(let j=0;j<8;j++)c.fillText(info[j],j%2?157:139,84+j*10,76)
   c.fillStyle='#ffc521';c.fillRect(18,40,64,24)
   c.font='900 11px Arial';c.fillStyle='#0a1118';c.fillText('HIGH CUBE',21,53,58)
   c.fillStyle='#191b21';c.fillRect(18,183,61,47)
   c.fillStyle='#c3c5c6'
   for(let k=0;k<7;k++)c.fillRect(21,187+k*6,43+rng.int(13),2)
   for(const x of [30,99,157,226]){
    c.fillStyle='#11182774';c.fillRect(x-4,11,9,234)
    c.fillStyle='#686c74';c.fillRect(x-3,8,6,236)
    c.fillStyle='#bdc1bf';c.fillRect(x-2,8,2,236)
    c.fillStyle='#494d51'
    for(let k=0;k<4;k++)c.fillRect(x-6,14+71*k,13,11)
    c.fillStyle='#d1ceba';c.fillRect(x-16,168,34,5)
   }
   for(const x of [6,234]){
    for(let i=0;i<4;i++){
     c.fillStyle='#232023';c.fillRect(x,34+59*i,16,10)
     c.fillStyle='#a7a9a4';c.fillRect(x,34+59*i,16,8)
    }
   }
   c.restore()
  }
  c.restore()
 }
 return detailTexture(new T.CanvasTexture(c.canvas),false,8)
}

const panels=streetFunctions+`
uniform sampler2D loads;
void main(){
 clipMirror();
 vec3 dir=cameraPosition-worldPoint;
 float d=length(dir);
 vec3 eye=dir/d,n=normalize(worldNormal);
 bool horizontal=abs(n.y)>.5;
 // Perspective interpolation can move a constant palette byte by one ULP.
 // Quantise before hashing to keep each enamel panel stable under motion.
 float seed=floor(.5+finishCode);
 bool side=seed>128.?abs(n.z)>.5:abs(n.x)>.5;
 bool ends=!horizontal&&!side;
 vec2 uv=(horizontal&&seed>128.?coord.yx:coord)/vec2(side?13.:2.5,horizontal?13.:2.61);
 vec2 part=floor(uv);
 vec2 q=fract(uv);
 float rnd=hash21(part+seed*vec2(17.,.86));
 float id=floor(8.*rnd);
 vec2 decal=vec2(ends?.75+.125*step(.51,fract(rnd*43.)):0.,.875-id*.125);
 vec2 dim=vec2(ends?.125:.75,.125);
 vec2 st=decal+(q*.979+.0105)*dim;
 vec3 texel=textureGrad(loads,st,dFdx(uv)*dim,dFdy(uv)*dim).rgb;
 vec2 edge=min(q,1.-q)*vec2(side?13.:2.5,horizontal?13.:2.61);
 vec2 stride=fwidth(coord);
 float pitch=side?.354:.517;
 float fold=fract((horizontal?coord.y:coord.x)/pitch);
 float rib=smoothstep(.116,.234,fold)-smoothstep(.582,.712,fold);
 float groove=1.-smoothstep(.018,.131,horizontal?stride.y:stride.x);
 float rim=min(edge.x,edge.y);
 float unbevelled=smoothstep(.079,.147,rim);
 float track=(smoothstep(.1,.172,fold)-smoothstep(.172,.24,fold))-
             (smoothstep(.581,.637,fold)-smoothstep(.637,.709,fold));
 vec3 col=linearInk(texel);
 if(horizontal)col=mix(vec3(.027,.045,.057),vec3(.214,.161,.136),rnd)*.92+.02;
 vec2 wrinkle=(horizontal?vec2(0.,track):vec2(track,0.));
 n=normalMap(n,vec3(wrinkle,0.),vec2(coord.x,coord.y),.578*unbevelled*groove*(ends?.196:1.));
 float gap=1.-smoothstep(.014,.032+.51*max(stride.x,stride.y),rim);
 float metal=1.-smoothstep(.082,.124,rim);
 float wear=fb(coord*vec2(5.75,.681));
 col*=.963+.072*wear+.114*(rnd-.5);
 col*=1.-.34*unbevelled*rib*groove*(ends?.36:1.);
 col=mix(col,vec3(.166,.179,.178),metal*.23);
 float chip=smoothstep(.53,.821,wear)*metal;
 col=mix(col,vec3(.176,.078,.035),chip*.775);
 float rough=.572-.329*wet-.116*metal;
 float x=shadeAt(worldPoint,n);
 float occlusion=(1.-.736*gap)*(1.-.236*(1.-smoothstep(.022,.311,rim)));
 occlusion*=.656+.344*smoothstep(.0,1.35,worldPoint.y);
 vec3 lit=hemi(n)*occlusion+sunDiffuse(n,x);
 vec3 sky=reflectSky(reflect(-eye,n),rough);
 vec3 color=col*(lit+headlights(worldPoint,n)+lamp(worldPoint,n,eye,rough,1.))*
  (.94-.12*wet);
 color+=sunlight*x*spec(n,eye,rough,vec3(.053))*.541;
 color+=sky*(.011+power5(sat(1.-dot(n,eye)))*.095)*(.532+wet);
 color=mix(color,vec3(.011,.014,.02),gap*.748*groove);
 gl_FragColor=vec4(fog(color,-eye,d,worldPoint.y),1.);
}
`
// Share the original decal sheet among adjacent stream cells. Dispose on
// the last exit so a trip back downtown releases both texture and program.
type Sheet={users:number;image:T.Texture;material:T.ShaderMaterial}
const live=new WeakMap<Optics,Sheet>()
export function steel(q:Studio){
 let pack=live.get(q.d)
 if(!pack){
  const image=freightLivery()
  const material=new T.ShaderMaterial({uniforms:{...q.d.u,loads:{value:image}},vertexShader:streetVertex,fragmentShader:panels})
  pack={users:0,image,material}
  live.set(q.d,pack)
 }
 const ref=pack
 ref.users++
 q.chunk.cleanup(()=>{
  if(--ref.users)return
  live.delete(q.d)
  ref.material.dispose()
  ref.image.dispose()
 })
 return pack.material
}
