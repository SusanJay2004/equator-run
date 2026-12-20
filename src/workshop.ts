import * as T from 'three'
import {Batch,S,V} from './geometry'
import {cos,sin,TAU} from './math'
import {Display,GROUND} from './render'
import {roadWheel} from './alloy'
import {P,dist2} from './math'
import type {Scenery} from './roads'
import {serviceLots,shutterHeight,pitStop} from './serviceLots'
import mural from '../assets/pitArt.webp'

const steel=0x31424e,carbon=0x111a23,nickel=0xa7afb4,ochre=0xff7421,red=0xe23b23,laser=0x4ee6e1,white=0xeaf5ff,shop=S.service
const sides=[-1,1]
export const pit={x:0,y:.012,z:-1520,yaw:0}
export const locations=[
 {name:'港湾工场',...pit,hour:16.96,wet:.81},
 {name:'金沙暮色',x:64,z:459.4,y:.016,yaw:-Math.PI*.5,hour:18.54,wet:.78},
 {name:'牛车水夜雨',x:-523,z:45,y:.016,yaw:0,hour:20.2,wet:1},
 {name:'小印度晨光',x:401,z:-491,y:.016,yaw:Math.PI*.5,hour:8.28,wet:.15}
]
const signs=new Map<number,T.MeshBasicMaterial>()
function insignia(variant:number){
 if(signs.has(variant))return signs.get(variant)!
 const a=document.createElement('canvas')
 a.width=1536;a.height=384
 const c=a.getContext('2d')!
 const ink=variant===2?'#082735':'#fcf4e3'
 const accent=variant===0?'#ff743b':variant===1?'#5af5dc':'#d3310c'
 c.fillStyle=['#092a34','#191e2e','#ffad31','#391c28'][variant];c.fillRect(0,0,a.width,a.height)
 c.strokeStyle=accent;c.lineWidth=5;c.strokeRect(14,14,1508,356)
 c.fillStyle=accent
 for(let i=0;i<4;i++){
  const x=71+i*55
  c.beginPath();c.moveTo(x+64,79);c.lineTo(x+105,79);c.lineTo(x+52,191);c.lineTo(x+105,305)
  c.lineTo(x+64,305);c.lineTo(x+9,191);c.closePath();c.fill()
 }
 c.fillStyle=ink
 c.font='italic 1000 177px Arial, sans-serif'
 c.fillText(['HARBOUR','NIGHT TIDE','PIT  01','EQUATOR'][variant],378,224,1060)
 c.font='bold 54px Arial, sans-serif'
 c.fillStyle=accent;c.fillText(['M O T O R S    /    港 湾 车 行','W H E E L S   +   T Y R E S','S T R A I T S   /   S E R V I C E','R A C I N G   D I V I S I O N'][variant],390,313,1052)
 for(let i=0;i<33;i++)c.fillRect(395+32*i,48,i%4===0?12:4,12)
 const t=new T.CanvasTexture(a)
 t.anisotropy=4
 const mat=new T.MeshBasicMaterial({map:t})
 signs.set(variant,mat)
 return mat
}
let texture:T.Texture
// A shutter can first appear in the middle of a fast road segment. Upload
// the shared mural and the four shop signs during the initial city build.
export function prepareWorkshop(d:Display){
 if(!texture){
  texture=new T.TextureLoader().load(mural,t=>d.renderer.initTexture(t))
  texture.anisotropy=6
 }
 for(const a of serviceLots)d.renderer.initTexture(insignia(a.id).map!)
}
function paintedDoor(w:number,h:number,x:number,y:number,z:number,row:number,d:Display){
 if(!texture)prepareWorkshop(d)
 const surface=new T.ShaderMaterial({
  uniforms:{lift:{value:0},sheet:{value:texture},day:d.uniforms.uDay,variant:{value:row}},
  vertexShader:`varying vec2 tex;uniform float lift;
   void main(){tex=uv;tex.y*=1.-lift;
    vec3 p=position;p.y+=${h.toFixed(4)}*(1.-uv.y)*lift;
    gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}`,
  fragmentShader:`varying vec2 tex;uniform sampler2D sheet;uniform float day,variant;
   void main(){
    vec2 uv=vec2(.003+tex.x*.994,.504+.492*tex.y-variant*.5);
    vec3 c=texture2D(sheet,uv).rgb;
    float rib=fract(tex.y*39.);
    float seam=smoothstep(.03,.087,rib)*(1.-.35*smoothstep(.82,.99,rib));
    float focus=1.-smoothstep(.004,.048,fwidth(tex.y));
    float lambert=.53+day*.266+.213*tex.y+.054*cos(16.*tex.x);
    float edge=smoothstep(.0,.086,min(tex.x,1.-tex.x));
    vec3 ink=c*lambert*mix(.873,.584+.416*seam,focus);
    ink+=vec3(.146,.159,.174)*smoothstep(.138,.085,abs(.205-rib))*focus;
    gl_FragColor=vec4(ink*(.71+.29*edge)+vec3(.013,.037,.038),1.);
   }`
 })
 const panel=new T.Mesh(new T.PlaneGeometry(w,h),surface)
 panel.rotation.y=Math.PI;panel.position.set(x,y,z)
 return panel
}
function bench(b:Batch,x:number,z:number,flip:boolean){
 b.place(x,0,z,flip?Math.PI:0,()=>{
  b.box(0,1.41,0,3.71,1.94,.11,0x42525d,S.grate)
  b.box(0,.47,-.412,3.66,.92,.737,red,shop)
  b.box(0,.971,-.417,3.73,.078,.824,nickel,S.machined)
  for(let i=0;i<3;i++)for(let j=0;j<5;j++){
   const x=1.19*(i-1),y=.182+j*.162
   b.box(x,y,-.801,1.15,.136,.061,j===4?carbon:red,shop)
   b.box(x,y+.035,-.841,.967,.028,.023,nickel,S.machined)
  }
  for(let i=0;i<11;i++){
   const x=-1.565+.13*i,y=1.39+i*.016,z=-.091
   b.cyl(x,y,z,.018,.44-.028*i,nickel,S.machined,6)
   b.tube([x,y-.144+i*.012,z],[x,y-.253+i*.012,z],.032,i<6?0x1588c5:red,shop)
   b.tube([x,1.613,z],[x,1.613,z-.049],.044,nickel,S.machined,8)
  }
  for(let j=0;j<9;j++){
   const x=.34+j*.17,y=1.141,h=.237+.037*(j%3)
   b.cyl(x,y,-.33,.069,h,[0xc4d7dd,0x36577d,0xef4426][j%3],shop,10)
   b.cyl(x,y+h/2+.025,-.33,.057,.053,carbon,shop,10)
   b.cyl(x,y,-.33,.071,.044,0xf8c842,shop,10)
  }
  b.box(.792,1.711,-.087,1.04,.587,.094,carbon,shop)
  for(let k=0;k<18;k++)b.box(.339+k*.054,1.59,-.141,.024,.127+.124*cos(k*1.8),.008,k<13?laser:ochre,S.strip)
  b.box(0,2.41,-.219,3.88,.14,.57,carbon,shop)
  b.box(0,2.333,-.419,3.47,.025,.127,white,S.lamp)
  for(const s of sides){
   b.box(s*1.84,1.27,-.12,.079,2.52,.248,steel,shop)
   b.box(s*1.84,1.621,-.254,.019,1.41,.025,laser,S.strip)
  }
 })
}
function rack(b:Batch,x:number,z:number,yaw:number){
 b.place(x,0,z,yaw,()=>{
  for(const s of sides)for(const t of sides)b.box(1.517*s,1.493,.38*t,.061,2.98,.06,ochre,shop)
  for(let j=0;j<3;j++){
   b.box(0,j*.91+.116,0,3.076,.068,.831,steel,shop)
   for(let i=0;i<9;i++){
    const x=(i-4)*.316,y=j*.91+.504
    b.tube([x-.154,y,0],[x+.15,y,0],.35,0x22272b,S.rubber,16)
    for(const s of sides)b.tube([x-.107*s,y,0],[x-.091*s,y,0],.353,0x090f16,S.rubber,16)
    if((j+i)%4===1)b.box(x,y,-.35,.187,.148,.013,nickel,shop)
   }
  }
 })
}
function lift(b:Batch,x:number,z:number,wide=false){
 b.place(x,0,z,0,()=>{
  for(const s of sides){
   const j=s*(wide?3.65:1.84)
   b.box(j,.077,0,.85,.15,.871,carbon,shop)
   b.box(j,2.094,0,.317,4.19,.537,0x157397,shop)
   b.box(j,2.13,-.271,.137,3.97,.038,steel,shop)
   b.box(j,2.74,-.297,.042,2.461,.021,laser,S.neon)
   b.box(j,1.164,-.332,.22,.376,.14,ochre,shop)
   for(let i=0;i<3;i++)b.tube([j,1.151+i*.059,-.402],[j,1.151+i*.059,-.441],.026,i?carbon:red,shop)
   for(const t of sides){
    b.beam([j,.3,0],[j*.44,.3,1.348*t],.143,ochre,shop)
    b.cyl(j*.44,.408,1.348*t,.127,.13,carbon,shop)
   }
  }
  b.box(0,4.192,0,wide?7.61:4,.21,.441,0x157397,shop)
 })
}
function serviceBay(b:Batch){
 b.box(0,6.196,0,20.7,.26,23.7,carbon,shop)
 for(const s of sides){
  b.box(s*10.276,3,0,.37,6.21,23.71,steel,shop)
  b.box(0,3,s*11.61,20.34,6.21,.47,steel,shop)
  b.box(s*10.032,.62,0,.136,1.22,22.9,s>0?0x145375:0x872a1a,shop)
  b.box(s*9.951,1.277,0,.032,.062,22.9,s>0?laser:ochre,S.strip)
  for(let j=-5;j<=5;j++){
   const z=j*2.02
   b.box(s*10.04,3.589,z,.184,4.38,.16,carbon,shop)
   b.box(s*9.948,3.369,z,.014,3.973,.028,s>0?laser:ochre,S.strip)
   if(j%2===0)b.poster(s*9.988,2.379,z+1.026,1.346,1.774,-s*Math.PI*.5,(j+6)%6)
  }
  for(let k=-2;k<=2;k++){
   const x=k*4.92
   b.box(x,2.91,s*11.196,.243,5.82,.38,carbon,shop)
   b.box(x,2.864,s*10.994,.075,4.92,.061,x>=0?laser:ochre,S.neon)
  }
  for(let i=0;i<4;i++){
   const y=5.31+.137*i
   b.tube([s*9.49,y,-11.5],[s*9.49,y,11.5],.058,i===0?red:nickel,shop)
  }
  for(const j of sides){
   b.box(s*6.38,2.641,j*5.873,.37,5.33,.373,steel,shop)
   b.box(s*6.38,2.84,j*5.873,.42,3.392,.421,carbon,shop)
   b.box(s*6.154,2.89,j*5.873,.041,3.11,.136,s>0?laser:ochre,S.lamp)
   b.box(s*6.38,.608,j*5.873,.592,1.216,.6,0xe39927,shop)
   for(let k=0;k<4;k++)b.box(s*6.38,.118+k*.29,j*5.873,.6,.119,.61,carbon,shop)
  }
 }
 for(let k=-3;k<=3;k++){
  const z=k*3.519
  b.box(0,5.573,z,20.42,.149,.128,steel,shop)
  b.box(0,5.968,z,20.42,.137,.128,steel,shop)
  for(let j=0;j<26;j++)b.beam([j*.78-10.14,j%2?5.573:5.968,z],[j*.78-9.36,j%2?5.968:5.573,z],.061,steel,shop)
  for(const s of sides)b.box(5.663*s,5.45,z,3.728,.071,.121,white,S.lamp)
 }
 for(const s of sides)for(let i=-1;i<=1;i++){
  const x=1.091*s,z=2.52*i+(s>0?.62:-.62)
  for(let j=0;j<6;j++){
   const a=TAU*j/6,q=a+TAU/6
   b.beam([x+1.405*cos(a),4.91,z+1.405*sin(a)],[x+1.405*cos(q),4.91,z+1.405*sin(q)],.117,white,S.lamp)
  }
 }
 b.box(0,1.962,11.22,9.51,3.96,.124,0x647986,S.shutter)
 for(const s of sides){
  b.box(s*4.825,2.206,11.036,.144,4.486,.218,carbon,shop)
  b.box(s*4.825,2.206,10.917,.074,4.317,.03,ochre,S.lamp)
 }
 b.box(0,4.182,11.12,9.916,.415,.41,carbon,shop)
 b.box(0,4.124,10.893,9.422,.096,.022,laser,S.lamp)
 bench(b,6.916,10.338,false);bench(b,-2.422,-10.66,true);bench(b,2.417,-10.66,true)
 rack(b,-7.43,10.467,0);rack(b,9.165,-2.26,-Math.PI*.5);rack(b,-9.168,2.238,Math.PI*.5)
 lift(b,-6.479,-8.168)
 for(let i=0;i<7;i++){
  const x=6.371+i%3*.719,y=Math.floor(i/3)*.961
  b.cyl(x,y+.466,-9.231,.345,.92,i%2?red:0x167894,shop,16)
  for(const h of [.026,.29,.673,.912])b.cyl(x,y+h,-9.231,.353,.043,nickel,S.machined,16)
 }
 // Coiled air lines suspended beside the rolling cabinets.
 for(const s of sides)for(let i=0;i<6;i++)b.ring([s*4.555,1.968,-10.68+.061*i],.34+.021*sin(i),.034,i<4?ochre:carbon,shop,20,true,0,TAU,1.43)
}
export class Workshop{
 readonly group=new T.Group()
 constructor(d:Display){
  const b=new Batch(),floor=new Batch()
  serviceBay(b)
  this.group.add(b.mesh(d.mat,true))
  this.group.add(paintedDoor(9.45,3.93,0,1.993,11.115,0,d))
  floor.tile(0,.003,0,20.63,23.79,0x1f2a34,S.workfloor)
  const f=floor.mesh(d.mat,true)
  f.layers.set(GROUND);this.group.add(f)
  for(const [i,x,y,z,a,w] of [[0,0,3.783,-10.371,0,8.474],[1,9.532,3.935,-.03,-Math.PI/2,6.8],[2,0,5.025,10.753,Math.PI,4.69],[3,-9.531,3.94,-.03,Math.PI/2,6.75]]){
   const banner=new T.Mesh(new T.PlaneGeometry(w,w*.25),insignia(i))
   banner.position.set(x,y,z);banner.rotation.y=a;this.group.add(banner)
  }
  for(let i=0;i<4;i++){
   const wheel=roadWheel(0,-1,i).mesh(d.mat,true)
   wheel.position.set(8.237,1.092,1.031+i*.906);this.group.add(wheel)
  }
  const rail=new Batch()
  rail.box(8.228,.702,2.411,.57,.12,4.128,steel,shop)
  for(const s of sides)rail.box(8.231,.33,2.416+1.832*s,.43,.67,.148,steel,shop)
  this.group.add(rail.mesh(d.mat))
  this.group.position.set(0,0,pit.z)
  d.scene.add(this.group);this.group.visible=false
 }
}
function storefront(index:number){
 const b=new Batch(),accent=index%2?ochre:laser
 b.box(0,4.621,5.54,11.83,.414,11.28,carbon,shop)
 b.box(0,2.187,10.982,11.54,4.466,.296,steel,shop)
 b.box(0,5.483,.018,11.82,2.211,.442,carbon,shop)
 b.box(0,6.632,.031,12.019,.196,.726,nickel,S.machined)
 b.box(0,4.388,-.442,11.923,.152,1.38,carbon,shop)
 b.box(0,4.388,-1.153,11.892,.082,.047,accent,S.neon)
 b.box(0,4.286,-.712,10.36,.061,.181,white,S.lamp)
 b.box(0,5.482,-.21,5.98,1.71,.13,0x081827,shop)
  b.label(0,5.492,-.293,5.868,1.511,0,4)
 for(const s of sides){
  b.box(s*5.491,2.262,5.544,.706,4.619,11.178,steel,shop)
  b.box(s*5.213,2.231,0,1.277,4.47,.52,carbon,shop)
  b.box(s*4.719,2.244,-.281,.069,4,.084,accent,S.lamp)
  b.box(s*5.243,5.053,-.237,1.13,.071,.057,nickel,shop)
  b.box(s*4.399,5.078,-.255,2.458,.087,.065,accent,S.neon)
  b.box(s*4.399,5.991,-.255,2.458,.087,.065,accent,S.neon)
  b.label(s*4.399,5.54,-.277,2.514,.688,0,s>0?[16,18,19,25][index]:63)
  b.box(s*5.494,5.561,1.547,.853,2.095,2.835,steel,shop)
  b.box(s*3.46,5.022,8.341,1.834,.611,1.558,nickel,shop)
  for(let i=0;i<5;i++)b.box(s*3.46,4.87+.07*i,7.549,1.61,.033,.027,carbon)
  for(let j=0;j<7;j++)b.box(s*5.23,.38+j*.237,-.291,.79,.085,.062,j%2?ochre:carbon,shop)
  b.box(s*3.882,4.343,5.308,.138,.113,9.365,white,S.lamp)
  b.box(s*3.281,.166,4.739,.056,.013,8.341,ochre,S.strip)
  b.box(s*1.739,.168,4.918,.069,.015,6.523,accent,S.strip)
  for(let k=0;k<8;k++){
   b.box(s*2.093,.174,1.684+k*.927,.43,.015,.103,0xffdfad,S.mark,s*.44)
  }
  for(let i=0;i<3;i++)b.box(s*3.47,4.368,2.36+i*3.125,3.58,.053,.192,white,S.lamp)
  bench(b,s*2.378,10.492,false)
 }
 lift(b,0,5.432,true)
 rack(b,-4.686,4.734,Math.PI/2)
 rack(b,4.686,5.272,-Math.PI/2)
 return b
}
export class ServiceStations{
 private shops:ReturnType<ServiceStations['build']>[]
 constructor(private d:Display,sc:Scenery){
  this.shops=serviceLots.map(a=>{
   sc.glow(a,12,a.id%2?ochre:laser,.54)
   sc.glow({x:a.x,z:a.z+a.side*6.39},9.68,white,.91)
   sc.shade({x:a.x,z:a.z+a.side*4.593},18.3,19,.73)
   return this.build(a)
  })
 }
 private build(a:typeof serviceLots[number]){
  const b=storefront(a.id),root=new T.Group()
  const door=paintedDoor(9.381,4.138,0,2.22,-.101,(a.id+1)%2,this.d)
  const banner=new T.Mesh(new T.PlaneGeometry(6.299,1.573),insignia(a.id))
  banner.position.set(0,3.34,10.216);banner.rotation.y=Math.PI
  const line=new Batch()
  line.box(0,0,0,3.418,.047,.06,laser,S.lamp)
  for(const sign of [-1,1])line.box(sign*1.736,-.894,0,.047,1.813,.06,laser,S.lamp)
  const scan=line.mesh(this.d.mat)
  root.add(b.mesh(this.d.mat,true),door,banner,scan)
  root.position.set(a.x,0,a.z);root.rotation.y=-a.yaw;this.d.scene.add(root)
  return {root,a,door,scan}
 }
 update(p:P,repair=0){
  for(const {a,root,door,scan} of this.shops){
   root.visible=dist2(a,this.d.camera.position)<267**2
   if(!root.visible)continue
   const lift=shutterHeight(a,p)
   door.material.uniforms.lift.value=lift;door.visible=lift<.997
   scan.visible=repair>0&&pitStop(p)===a
   if(scan.visible)scan.position.set(0,2.185,5.119-3.08*cos(TAU*repair))
  }
 }
}
