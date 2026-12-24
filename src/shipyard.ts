import * as T from 'three'
import {Batch,Ink,S,V,UV} from './geometry'
import {at,cos,sin,TAU,abs,max,lerp} from './math'
import type {Scenery} from './roads'
import {SMALL,DETAIL,FINE} from './layers'
import {berth,shipPoint} from './liner'
import atlas from '../assets/tideline.webp'

export const pearl=0xfff3d9,white=0xe7e6e2,putty=0xa5adb7,navy=0x132336,deep=0x09172c
export const red=0xf03b28,orange=0xfd7028,teal=0x0d525b,lagoon=0x1cded3,cyan=0x71f5ff
export const brass=0xf8b759,cham=0xffdc8b,lemon=0xffcf79,warm=0xffedbb,steel=0x84919f
export const oak=0xc18b5a,burl=0x803b24,wine=0x761930

// Painted signs are a separate draw so the main city shader needs no extra
// texture unit. UVs are inset to keep even distant lettering on its own row.
type Placard={text:string,small:string,bg:string,fg:string,key:string}
export class Shipyard{
 keel=new Batch()
 trim=new Batch()
 room=new Batch()
 fine=new Batch()
 glass=new Batch()
 type=new Batch()
 cover=new Batch()
 portions=[this.keel,this.trim,this.room,this.fine,this.glass,this.type,this.cover]
 index:Placard[]=[]
 constructor(public sc:Pick<Scenery,'glow'|'shade'>){}
 place(x:number,y:number,z:number,a:number,build:()=>void){
  const parts=this.portions
  const next=(i:number)=>i===parts.length?build():parts[i].place(x,y,z,a,()=>next(i+1))
  next(0)
 }
 glow(u:number,v:number,r:number,c:Ink,intensity:number){
  this.sc.glow(shipPoint(u,v),r,c,intensity)
 }
 name(x:number,y:number,z:number,w:number,h:number,a:number,text:string,small='',bg='#0e2334',fg='#ffdc93'){
  const key=[text,small,bg,fg].join('/')
  let n=this.index.findIndex(p=>p.key===key)
  if(n<0){n=this.index.length;this.index.push({text,small,bg,fg,key})}
  const u=n%2*.5,v=1-Math.floor(n*.5)/16
  const uv:UV=[u+.002,v-.0608,u+.498,v-.0017]
  this.type.panel(x,y,z,w,h,a,0xffffff,0,uv)
 }
 sheet(){
  if(this.index.length>32)throw new RangeError('Cruise signage atlas is full')
  const sheet=document.createElement('canvas')
  sheet.width=sheet.height=2048
  const g=sheet.getContext('2d')!
  for(const [i,p] of this.index.entries()){
   g.save()
   g.translate((i%2)*1024+512,Math.floor(i*.5)*128+64)
   g.fillStyle=p.bg;g.fillRect(-512,-64,1024,128)
   g.strokeStyle=g.fillStyle=p.fg;g.textAlign='center';g.textBaseline='middle'
   g.font=(p.small?'bold 63px':'bold 78px')+' Georgia, "Microsoft YaHei", sans-serif'
   const w=g.measureText(p.text).width,size=Math.min(1,824/w)
   const gap=Math.min(18,(820/size-w)/Math.max(1,p.text.length-1))
   g.save()
   g.scale(size,1)
   let cx=-(w+(p.text.length-1)*gap)*.5
   for(const c of p.text){
    const w=g.measureText(c).width
    g.fillText(c,cx+w*.5,p.small?-16:3);cx+=w+gap
   }
   g.restore()
   if(p.small){
    g.font='bold 25px Arial,"Microsoft YaHei",sans-serif'
    g.fillText(p.small,0,36,804)
   }
   for(const s of [-1,1]){
    g.strokeStyle=p.fg;g.lineWidth=2
    g.save();g.translate(s*453,0)
    for(const w of [12,19]){
     g.beginPath();g.moveTo(-w,0);g.lineTo(0,w*1.63);g.lineTo(w,0);g.lineTo(0,-w*1.63);g.closePath();g.stroke()
    }
    g.fillRect(-40,-1,80,2);g.restore()
   }
   g.restore()
  }
  const map=new T.CanvasTexture(sheet)
  return map
 }
 finish(sc:Scenery){
  const {x,z}=berth
  sc.attach(this.keel,0,2190,x,z)
  sc.attach(this.trim,SMALL,842,x,z)
  sc.attach(this.room,DETAIL,492,x,z)
  sc.attach(this.fine,FINE,253,x,z)
  const pane=sc.addGeometry(this.glass.geometry(true),DETAIL,558,x,z,true)
  const {uDay,uDusk,uHorizon,uZenith,uSun,uTime}=sc.display.uniforms
  pane.material=new T.ShaderMaterial({
   uniforms:{uDay,uDusk,uHorizon,uZenith,uSun,uTime},
   side:T.DoubleSide,transparent:true,depthWrite:false,forceSinglePass:true,
   vertexShader:`
    varying vec3 n;varying vec3 w;
    void main(){
     n=normal;w=position;
     gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
    }`,
   fragmentShader:`
    varying vec3 n;varying vec3 w;
    uniform vec3 uSun,uHorizon,uZenith;
    uniform float uDay,uDusk;
    void main(){
     vec3 e=normalize(cameraPosition-w);
     vec3 d=normalize(n);
     vec3 r=reflect(-e,d);
     float a=abs(dot(d,e));
     float rim=pow(max(0.,1.-a),4.);
     vec3 sky=mix(uHorizon,uZenith,smoothstep(.01,.86,r.y));
     sky=mix(vec3(.07,.16,.209),sky,smoothstep(-.32,.07,r.y));
     sky+=vec3(1.,.75,.42)*pow(max(0.,dot(uSun,r)),142.)*3.*uDay;
     float line=pow(.5+.5*sin(15.*r.y+5.*r.x),12.);
     vec3 layer=mix(vec3(.038,.295,.346),sky,.715)+vec3(.146,.095,.048)*line;
     gl_FragColor=vec4(layer,.186+.41*rim+.069*uDay);
    }`
  })
  if(!this.index.length)return
  const map=this.sheet()
  map.anisotropy=Math.min(8,sc.display.renderer.capabilities.getMaxAnisotropy())
  const m=sc.addGeometry(this.type.geometry(true),SMALL,634,x,z,true)
  const lettering=new T.ShaderMaterial({
   uniforms:{uDay,uHorizon,atlas:{value:map}},
   side:T.DoubleSide,
   vertexShader:`
    varying vec2 v;varying float d;
    void main(){
     v=uv;d=length(position-cameraPosition);
     gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
    }`,
   fragmentShader:`
    varying vec2 v;varying float d;uniform vec3 uHorizon;
    uniform float uDay;uniform sampler2D atlas;
    void main(){
     vec3 col=texture2D(atlas,v).rgb;
     col*=.918+.374*(1.-uDay)*smoothstep(.28,.76,col.r);
     gl_FragColor=vec4(mix(uHorizon,col,exp(-.0014*max(0.,d-23.))),1.);
    }`
  })
  m.material=lettering
  const framed=sc.addGeometry(this.cover.geometry(true),DETAIL,328,x,z,true)
  const mat=lettering.clone(),paint=new T.TextureLoader().load(atlas)
  paint.anisotropy=map.anisotropy
  mat.uniforms={uDay,uHorizon,atlas:{value:paint}}
  framed.material=mat
 }
}

// Follow the slope of a passage or a staircase, keeping stanchions vertical.
export function banister(yard:Shipyard,a:V,b:V,spacing=1.94,kind=0){
 const {trim:t,room:r,fine:f}=yard
 const n=Math.ceil(Math.hypot(a[0]-b[0],a[2]-b[2])/spacing)
 const lift=(p:V,h:number):V=>[p[0],p[1]+h,p[2]]
 const cap=kind===0?pearl:brass
 t.beam(lift(a,1.11),lift(b,1.11),.105,cap,kind?S.gilt:S.marine,.087)
 r.beam(lift(a,.168),lift(b,.168),.064,steel,S.railSteel)
 if(kind){
  yard.glass.quad(lift(a,.17),lift(b,.17),lift(b,1.062),lift(a,1.062))
  f.beam(lift(a,1.056),lift(b,1.056),.051,warm,S.strip,.021)
 }else for(const y of [.48,.787])f.beam(lift(a,y),lift(b,y),.023,pearl,S.marine)
 for(let i=0;i<n;i++){
  const x=lerp(a[0],b[0],i/n),y=lerp(a[1],b[1],i/n),z=lerp(a[2],b[2],i/n)
  r.box(x,y+.552,z,.062,1.11,.064,kind?brass:putty,kind?S.gilt:S.marine)
 }
}
export function edgeStrip(b:Batch,pts:V[],d:number,c:Ink,s:number){
 for(let i=1;i<pts.length;i++)b.beam(pts[i-1],pts[i],d,c,s)
}
export function crossSection(b:Batch,x:number,y:number,z:number,w:number,d:number,
 x2:number,y2:number,z2:number,w2:number,d2:number,c:Ink,s=0,n=24,closed=false){
 const pt=(i:number,k=0):V=>{
  const v=i*TAU/n,m=cos(v),q=sin(v)
  return k?[x2+w2*m,y2,z2+d2*q]:[x+w*m,y,z+d*q]
 }
 for(let i=0;i<n;i++){
  const a=pt(i),q=pt(i+1),r=pt(i+1,1),p=pt(i,1)
  b.quad(a,p,r,q,c,s,[i/n,0,(i+1)/n,1])
  if(closed)b.tri([x2,y2,z2],r,p,c,s)
 }
}
export function pennant(b:Batch,x:number,y:number,z:number,size=1){
 const wave=(t:number,v:number):V=>[x-size*3.13*t,y-v*size*1.94+sin(t*7)*size*.161-t*.224*size,z+size*sin(t*8.24)*.274]
 for(let i=0;i<9;i++){
  const t=i/9,a=t+1/9
  for(let j=0;j<2;j++)b.quad(wave(t,j/2),wave(a,j/2),wave(a,(j+1)/2),wave(t,(j+1)/2),j?pearl:red,S.cloth)
 }
 for(const sign of [-1,1])for(let i=0;i<13;i++){
  const mark=(angle:number,off:number):V=>{
   const u=.169+cos(angle)*.102+off*.044,v=.233+sin(angle)*.163
   const p=wave(u,v);p[2]+=sign*.024*size;return p
  }
  const a=i*TAU/13,q=(i+1)*TAU/13
  b.quad(mark(a,0),mark(a,1),mark(q,1),mark(q,0),pearl,S.cloth)
 }
}
