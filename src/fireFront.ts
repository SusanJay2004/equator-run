import * as T from 'three'
import {Batch,S,type UV} from './geometry'
import {DETAIL,SMALL,FX,COACH} from './layers'
import type {BlazeDisplay as Display,FrontPrint as FleetSigns} from './blazePort'
import {RNG,cos,dist2,min,sin,TAU} from './math'
import type {Call} from './alarms'
import {offWall,type Aim} from './swiftRig'
import {rescuePosition} from './responders'
import type {FireShift} from './fireShift'
import {Ginger} from './catRig'
import {Kitten} from './kitten'
import {A} from './homeMaterial'
import {alloy,amber,carbon,hivis,iron,ivory,pi} from './swiftBody'

const dark=0x332c2b,rust=0x5d3d36,white=0xfffcea,red=0xd62c24
const cream=0xe2dbca,blue=0x11667b,sand=0xbba484
const tones=[0x165e63,0x823826,0x1e2844,0x198379,0x363f46]
const titles=[
 ['霞光旅店','SKYLIGHT  HOTEL','SINCE   1982','#0f333f','#ffdb86'],
 ['旧点心行','DIM  SUM   •   TEA','老 街 糕 点','#811e1e','#fff0bd'],
 ['光路放映厅','L U M E N   •   C I N E M A','SCREEN   03','#151929','#ff9162'],
 ['七 座','TOA  PAYOH','BLOCK   07','#066b70','#fffadc'],
 ['海风机库','HARBOUR   AIR','HANGAR   C','#142632','#fed448']
]
type TypeSheet={big:UV;plate:UV;small:UV;unit:UV;cordon:UV;badge:UV}
export function facadeType(id:number,d:Display,sign:FleetSigns){
 const sheet=document.createElement('canvas')
 sheet.width=1536;sheet.height=768
 const c=sheet.getContext('2d')!
 const [title,name,sector,base,hot]=titles[id]
 const ink='#fff1c7'
 c.textAlign='center';c.textBaseline='middle'
 const plate=(x:number,y:number,w:number,h:number,bg:string,draw:(w:number,h:number)=>void):UV=>{
  c.save();c.translate(x,y);c.fillStyle=bg;c.fillRect(0,0,w,h);draw(w,h);c.restore()
  return [(x+1)/1536,1-(y+h-1)/768,(x+w-1)/1536,1-(y+1)/768]
 }
 const edge=(w:number,h:number,col:string,r=7)=>{
  c.lineWidth=4;c.strokeStyle=col;c.strokeRect(r,r,w-r*2,h-r*2)
 }
 const word=(t:string,x:number,y:number,size:number,col:string,w:number,font='Arial')=>{
  c.fillStyle=col;c.font='900 '+size+'px '+font+',"Microsoft YaHei",sans-serif';c.fillText(t,x,y,w)
 }
 const big=plate(0,0,1536,238,base,(w,h)=>{
  edge(w,h,hot);edge(w,h,hot,15)
  c.shadowBlur=9;c.shadowColor=hot
  word(title,w*.217,h*.515,111,hot,w*.348)
  word(name,w*.687,h*.519,id===2?111:121,ink,w*.531,id===0?'Georgia':'Arial')
  c.fillRect(.4*w,.235*h,6,.53*h)
 })
 const sectorMark=plate(0,243,716,179,base,(w,h)=>{
  edge(w,h,hot);word(sector,w*.5,h*.51,91,hot,w*.896)
 })
 const unit=plate(723,243,808,179,'#fddec0',(w,h)=>{
  edge(w,h,'#2c373a')
  word('42    /    SWIFT',w*.5,h*.54,92,'#2c373a',w*.9)
 })
 const small=plate(0,430,822,144,base,(w,h)=>{
  word(name,w*.5,h*.53,86,'#ecf8ea',w*.95)
 })
 const cordon=plate(0,579,1189,183,'#25374c',(w,h)=>{
  edge(w,h,'#e0e973')
  word('救援进行中    •    ROAD  CLOSED',w*.5,h*.5,96,'#ffffef',w*.9)
 })
 const badge=plate(1203,435,328,321,base,(w,h)=>{
  edge(w,h,hot)
  word(id===3?'07':id===4?'C':id===2?'03':id===1?'喜':'S',w*.5,h*.544,247,hot,w*.83,'Georgia')
 })
 const map=new T.CanvasTexture(sheet)
 map.anisotropy=min(8,d.renderer.capabilities.getMaxAnisotropy())
 const {uDay,uHorizon}=d.uniforms,m=sign.material
 const mat=new T.ShaderMaterial({vertexShader:m.vertexShader,fragmentShader:m.fragmentShader,
  side:T.DoubleSide,uniforms:{uDay,uHorizon,atlas:{value:map}}})
 return {marks:{big,plate:sectorMark,unit,small,cordon,badge},mat,map}
}

function compressor(b:Batch,x:number,y:number,z:number){
 b.box(x,y,z,.882,.519,.423,cream,S.paint)
 b.box(x+.139,y,z-.219,.52,.482,.036,carbon)
 for(const t of [-1,1]){
  b.box(x+t*.304,y-.309,z,.054,.095,.552,iron)
  b.beam([x+t*.305,y-.316,z-.186],[x+t*.305,y-.564,z+.226],.031,iron)
 }
 b.ring([x+.149,y,z-.256],.191,.018,alloy,S.chrome,24,true)
 for(let j=0;j<7;j++)b.box(x+.14,y-.169+j*.056,z-.268,.446,.016,.021,ivory,S.paint)
 b.box(x-.263,y-.055,z-.219,.173,.065,.019,blue)
}

function sash(b:Batch,at:Aim,id:number,loft:number,seed:number){
 const tint=tones[id],rand=new RNG(seed+1537)
 const w=id===1?2.49:id===3?2.787:3.036,h=id===1?2.233:2.507
 b.place(-at.u,at.y,0,0,()=>{
  // Windows project from the same wall plane as the seats. A deep return
  // closes gaps over different floor plates without erasing the host facade.
  b.box(0,0,loft*.5,w+.316,h+.236,loft+.127,tint)
  b.box(0,0,-.093,w+.11,h,.135,0x231d22)
  b.box(0,0,-.177,w-.179,h-.173,.086,0x140f17)
  for(const t of [-1,1]){
   const x=(w*.5-.027)*t,y=(h*.5-.018)*t
   b.box(x,0,-.168,.157,h,.312,id===3||id===1?cream:iron,S.paint)
   b.box(0,y,-.194,w,.086,.433,alloy,S.chrome)
   b.box(0,y,-.276,w+.133,.114,.392,id===1?cream:tint,S.paint)
   if(id===1){
    b.box(x+.198*t,.033,-.191,.306,h-.134,.179,blue,S.paint)
    for(let i=0;i<14;i++)b.box(x+.198*t,-h*.418+i*.142,-.281,.304,.069,.054,tint)
   }
  }
  b.box(0,-h*.5-.085,-.273,w+.291,.123,.696,id===3?cream:id===1?ivory:iron,S.paint)
  for(const t of [-1,1]){
   b.box(.404*w*t,0,-.27,.071,h,.146,dark)
   b.box(0,.301*h*t,-.239,w,.031,.053,0x553b30)
  }
  // Rough broken glazing and a charred mullion in each unit.
  for(let j=0;j<13;j++){
   const x=rand.range(-.471,.471)*w,t=j%2?-1:1
   const y=t*(h*.5-.037),len=rand.range(.076,.332)
   b.tri([x-.109,y,-.227],[x+.131,y,-.232],[x+rand.range(-.129,.105),y-len*t,-.271],j%3===0?iron:0x393538)
  }
  b.beam([-.23,h*.46,-.24],[.047,-.194,-.305],.059,rust)
  b.beam([-.02,-.174,-.309],[.19,-h*.48,-.28],.068,carbon)
  for(let j=0;j<6;j++){
   const x=rand.range(-.38,.38)*w
   b.box(x,-h*.47+rand.range(0,.145),-.253,rand.range(.124,.58),.124,.172,j%2?dark:carbon,0,rand.range(-.6,.6))
  }
 })
}

function balcony(b:Batch,words:Batch,s:TypeSheet,id:number,at:Aim,loft:number){
 const accent=tones[id]
 b.place(-at.u,at.y,0,0,()=>{
  b.box(0,1.236,loft*.5,2.734,2.519,loft+.082,accent)
  b.box(0,1.159,-.08,1.895,2.346,.142,ivory)
  b.box(0,1.161,-.161,1.756,2.27,.084,0x161c26)
  b.box(.532,1.134,-.226,.588,2.249,.124,accent,S.paint)
  b.box(.53,1.664,-.297,.478,.779,.025,carbon,S.window)
  b.box(.354,1.057,-.312,.156,.039,.043,alloy,S.chrome)
  b.box(-.73,1.177,-.204,.05,2.31,.042,cream)
  b.box(0,2.426,-.205,2.773,.173,.658,id===1?cream:accent,S.paint)
  b.box(0,2.357,-.431,.878,.066,.053,0xffeaad,S.lamp)
  b.box(0,-.086,(loft-1.163)*.5,3.153,.193,loft+1.163,id===1?ivory:alloy,S.paint)
  b.box(0,-.13,-1.121,3.18,.197,.122,accent,S.paint)
  b.box(0,-.25,-1.137,3.232,.059,.114,id===4?hivis:ivory,S.paint)
  for(const t of [-1,1]){
   const x=1.477*t
   b.beam([x,-.217,-1.029],[x,-.896,.183],.078,iron)
   b.box(x,.535,-.558,.047,1.044,.045,cream,S.chrome)
   for(let j=0;j<4;j++){
    const u=(.639+.269*j)*t
    b.box(u,.513,-1.121,.047,1.036,.045,id===1?ivory:iron,S.paint)
   }
   b.box(x,.982,-.573,.071,.076,1.193,id===1?ivory:iron,S.paint)
   b.box(1.069*t,.985,-1.124,.917,.068,.066,ivory,S.chrome)
   for(let j=0;j<2;j++)b.box(x,.033+j*1.003,-1.102,.089,.089,.083,amber,S.lamp)
  }
  words.panel(1.135,1.651,-.056,.362,.36,0,white,0,s.badge)
  // The white scarf is visible at the kerb, even before the HUD appears.
  b.box(-1.04,.846,-1.142,.331,.306,.073,white,S.cloth)
  b.beam([-1.046,.776,-1.177],[-1.057,.436,-1.248],.249,white,S.cloth,.029)
  for(let j=0;j<6;j++)b.box(-1.122+j*.031,.388,-1.253,.013,.128,.012,white,S.cloth)
  b.box(-1.054,.493,-1.252,.243,.028,.026,red,S.cloth)
 })
}
export function details(c:Call,b:Batch,words:Batch,s:TypeSheet){
 const id=c.id,width=c.width,r=width*.5
 const depth=[2.531,1.729,2.573,6.382,2.273][id],tint=tones[id]
 const sign=(x:number,y:number,z:number,w:number,h:number,ink:UV)=>{
  b.box(x,y,z,w+.151,h+.121,.237,iron,S.paint)
  b.box(x,y,z-.114,w+.075,h+.059,.057,ivory,S.paint)
  words.panel(x,y,z-.154,w,h,0,white,0,ink)
 }
 if(id===0||id===2){
  const hi=id===2?25.873:15.926
  b.box(0,hi+.43,.083,width+.631,.178,1.311,tint,S.paint)
  sign(id===2?2.796:-5.671,id===2?23.977:13.436,-.123,id===2?9.8:6.694,id===2?1.574:1.153,s.big)
  for(const t of [-1,1]){
   b.box(t*r,hi-3.071,.32,.254,7,1.142,tint)
   for(let j=0;j<4;j++)b.box(t*r,hi-2.89+j*.422,-.249,.189,.051,.064,ivory,S.lamp)
  }
  if(id===0){
   compressor(b,6.314,13.478,-.232)
   compressor(b,7.589,13.478,-.232)
   for(const t of [-1,1]){
    b.box(t*7.1,12.772,-.11,3.943,.206,.513,cream)
    b.box(t*7.1,14.241,-.11,3.943,.206,.513,cream)
   }
  }else{
   for(let j=0;j<2;j++){
    const y=j?20.788:13.891
    for(const t of [-1,1])b.box(11.554*t,y-1.252,-.196,.146,3.472,.169,iron)
    b.box(0,y,.028,width+.168,.167,1.204,0x5e6e74,S.chrome)
    for(let i=-5;i<=5;i++){
     b.box(2.026*i,y+.153,-.416,.506,.191,.239,carbon)
     b.box(2.026*i,y+.153,-.554,.447,.088,.043,0xff6e22,S.lamp)
    }
   }
   for(const y of [16.923,17.312,17.701]){
    b.box(0,y,.175,width-.316,.048,.744,tint)
    b.box(1.272,y,-.224,5.442,.044,.079,0x85f5ef,S.neon)
   }
   for(let i=0;i<3;i++)compressor(b,-2.93-i*1.125,14.784,-.249)
   sign(-7.463,19.225,-.184,5.359,1.374,s.plate)
  }
 }else if(id===1){
  sign(.274,12.052,-.207,6.249,.994,s.big)
  for(const t of [-1,1]){
   const x=t*5.688
   b.tube([x,5.044,-.133],[x,12.96,-.133],.063,iron,S.chrome)
   for(let j=0;j<3;j++)b.cyl(x,5.898+j*3.218,-.134,.095,.057,ivory,S.paint)
   b.box(t*4.213,11.817,-.182,.092,.886,.111,iron)
   b.oval(t*4.213,11.892,-.236,.359,.433,.359,red,S.paint,14,7)
   for(const k of [-1,1])b.cyl(t*4.213,11.89+k*.37,-.239,.163,.113,0xdf983b,S.lamp)
  }
  for(const [i,x] of [-4.551,-3.663,-2.864].entries()){
   const d=.496+.053*i
   b.tube([x,7.909,.138],[x,7.909,-1.321],.021,iron,S.chrome)
   b.box(x,7.609,-.884,.062,.63,d,[0x476086,ivory,red][i],S.cloth)
   b.box(x,7.887,-.954,.075,.063,.075,rust)
  }
 }else if(id===3){
  // An extended balcony deck on the recessed estate block.
  b.box(0,11.628,depth*.5+.119,width+.224,14.643,depth,0xbad1cd)
  b.box(0,11.647,.081,width,14.31,.112,cream)
  for(let h=0;h<4;h++){
   const y=4.911+h*3.465
   b.box(0,y,.18,width+.134,.283,1.167,blue,S.paint)
   b.box(0,y+.193,-.332,width+.179,.093,.293,ivory,S.paint)
   for(let i=-2;i<=2;i++){
    const x=4.351*i
    if(c.heat.some(q=>Math.abs(q.u+x)<2.5&&Math.abs(q.y-y-1.659)<1.714))continue
    if(c.seats.some(q=>Math.abs(q.u+x)<2.64&&Math.abs(q.y-y)<2.463))continue
    b.box(x,y+1.75,.009,3.065,1.736,.173,white)
    for(const t of [-1,0,1])b.box(x+t*.936,y+1.747,-.081,.837,1.542,.067,0xb4c8d3,S.window)
    if(i%2===0)compressor(b,x+.173,y+.561,-.25)
   }
  }
  for(const t of [-1,1]){
   b.box(t*r,11.522,-.033,.281,14.83,.55,tint)
   b.box(t*r,2.195,1.422,.778,4.394,.856,0xdde5d8)
   b.box(t*r,.353,1.422,.836,.603,.914,tint)
   b.tube([(r-.351)*t,1.723,-.036],[(r-.351)*t,18.849,-.036],.071,iron,S.chrome)
  }
  b.box(0,19.037,.711,width+.86,.392,2.472,ivory)
  sign(5.583,17.653,-.298,5.841,1.249,s.plate)
  sign(-9.515,17.621,-.292,1.831,1.794,s.badge)
 }else{
  b.box(0,15.963,.538,width+.447,.349,2.802,iron)
  b.box(0,13.876,-.034,width+.481,.272,1.33,alloy,S.chrome)
  for(const t of [-1,1]){
   const x=t*(r+.083)
   b.box(x,8.02,-.108,.286,16.021,.514,sand)
   b.box(x,3.146,-.396,.341,5.949,.213,carbon)
   for(let j=0;j<7;j++)b.box(x,1.184+.673*j,-.511,.366,.307,.053,0xffb732,S.paint)
   b.box(t*6.879,14.729,.39,.388,2.064,1.419,iron)
   b.beam([x,15.71,-.221],[x-.936*t,14.277,-.226],.084,hivis)
  }
  sign(0,14.924,-.61,12.107,1.527,s.big)
  for(let j=0;j<12;j++){
   const x=-12+j*2.174
   b.box(x,13.125,-.266,1.823,.204,.227,iron)
   b.box(x,13.112,-.388,1.679,.093,.043,amber,S.lamp)
  }
  for(let j=0;j<5;j++){
   const x=(j-2)*4.725
   b.box(x,3.338,.051,.169,6.56,.579,tint)
   b.box(x-.378,4.943,-.212,.237,.334,.298,0xffcc33,S.lamp)
  }
 }
 for(const [i,q] of c.heat.entries())sash(b,q,id,depth,61342+i*36551)
 for(const q of c.seats)balcony(b,words,s,id,q,depth)
}

export function cordon(c:Call,b:Batch,words:Batch,s:TypeSheet){
 const road=offWall(c.wall,c.truck)
 for(const t of [-1,1]){
  // Leave the centre channel clear for the arriving appliance.
  for(let i=0;i<7;i++){
   const x=t*(14.431-1.677*i),z=-road+(3.573+.496*i)
   b.box(x,.097,z,.439,.101,.439,carbon)
   b.cyl(x,.462,z,.189,.637,0xeb481b,S.paint,10,.048)
   for(const y of [.329,.535])b.cyl(x,y,z,.236-y*.218,.107,ivory,S.paint,10,.213-y*.218)
   b.cyl(x,.838,z,.046,.112,amber,S.lamp)
  }
  const x=t*16.29
  for(const v of [-1,1])b.place(x,.042,-road+5.891*v,t*pi/2,()=>{
   for(const a of [-1,1]){
    b.box(a*1.498,.113,0,.377,.153,.99,carbon)
    b.box(a*1.498,.758,0,.083,1.252,.083,alloy,S.chrome)
    b.cyl(a*1.498,1.424,0,.082,.154,amber,S.lamp)
   }
   b.box(0,.883,0,3.464,.53,.173,white)
   for(let i=0;i<10;i++)b.box(-1.516+i*.332,.883,0,.153,.531,.189,red,S.paint)
   b.box(0,.935,0,2.42,.436,.276,iron)
   for(const a of [-1,1])words.panel(0,.935,a*.153,2.387,.386,a===-1?0:pi,white,0,s.cordon)
  })
 }
 const curb=-road+13.05
 for(const x of [-8.68,-7.24,-5.9]){
  b.box(x,.427,curb,.942,.486,.606,red,S.paint)
  b.box(x,.651,curb,.993,.098,.652,ivory,S.paint)
  for(const t of [-1,1])b.box(x+.266*t,.467,curb,.034,.551,.678,iron)
  words.panel(x,.453,curb-.312,.41,.099,0,white,0,s.unit)
 }
 for(const x of [3.9,-3.41]){
  const z=curb+.34
  b.cyl(x,1.347,z,.022,2.363,alloy,S.chrome)
  b.box(x,2.548,z,.72,.361,.197,carbon)
  b.box(x,2.548,z+.104,.634,.274,.043,0xf9f9cf,S.front)
  for(let j=0;j<3;j++)b.tube([x,.963,z],[x+.495*cos(j*TAU/3),.161,z+.495*sin(j*TAU/3)],.017,iron,S.chrome,6)
 }
}
function marks(c:Call,d:Display){
 const b=new Batch(),heat=Array.from({length:10},()=>new T.Vector2())
 for(let i=0;i<c.heat.length;i++){
  const p=c.heat[i]
  b.panel(-p.u,p.y+.241,-.53,c.id===1?3.76:4.29,c.id===1?3.329:4.352,0,white,i)
 }
 const mat=new T.ShaderMaterial({
  uniforms:{heats:{value:heat},tick:{value:0},grain:d.uniforms.uNoise},
  transparent:true,depthWrite:false,
  vertexShader:`
   varying vec2 local;
   attribute float surface;
   uniform vec2 heats[10];
   varying vec2 state;
   void main(){
    state=heats[int(surface+.5)];
    local=uv;
    gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
   }`,
  fragmentShader:`
   varying vec2 state,local;
   uniform float tick;
   uniform sampler2D grain;
   void main(){
    vec2 p=local*2.-1.;
    float heat=state.x;
    float soot=texture2D(grain,local*.471).b*.7+texture2D(grain,local*.172).r*.3;
    float rim=max(abs(p.x),abs(p.y+.09));
    float mask=1.-smoothstep(.582,.844,rim+.341*(soot-.46));
    float edge=smoothstep(.394,.783,rim);
    vec3 hot=vec3(1.167,.17,.021)*(.89+.11*sin(tick*23.61+p.x*3.));
    vec3 color=mix(vec3(.063,.047,.041),hot,heat*(1.-edge));
    float alpha=mask*(.417+(1.-heat)*.354+.173*edge);
    float water=texture2D(grain,local*vec2(.718,.052)+vec2(0.,tick*.126)).r;
    float mist=smoothstep(.34,.81,water)*state.y;
    color=mix(color,vec3(.54,.804,.952),mist*.797);
    gl_FragColor=vec4(color,alpha);
   }`
 })
 const sheet=new T.Mesh(b.geometry(true),mat)
 sheet.layers.set(FX);sheet.layers.enable(COACH);sheet.renderOrder=71
 return {sheet,heat}
}

class Ribbons{
 private model:Ginger
 private kitten=new Kitten()
 constructor(d:Display,host:T.Group){
  this.model=new Ginger(d.mat)
  this.model.root.traverse(m=>{
   if(!(m instanceof T.Mesh))return
   const tag=m.geometry.getAttribute('surface')
   for(let i=0;i<tag.count;i++)tag.setX(i,tag.getX(i)===A.fur?S.cloth:S.paint)
   m.layers.set(SMALL)
  })
  host.add(this.model.root)
 }
 show(a:FireShift,dt:number){
  const index=a.call.seats.findIndex(q=>q.skin===1)
  const root=this.model.root
  root.visible=index>=0
  if(index<0)return
  const f=rescuePosition(a,index)
  const pet=this.kitten
  pet.time=a.clock;pet.x=f.x;pet.y=f.y;pet.z=f.z;pet.yaw=f.yaw;pet.step=f.step*1.629
  pet.speed=f.speed;pet.pounce=f.jump;pet.meow=Math.max(0,sin(a.clock*3.18))*.51
  pet.tail=.84;pet.stretch=f.status==='safe'?.437:0
  this.model.animate(pet,false,dt)
  root.position.y+=f.y
  root.scale.setScalar(1.091)
 }
}

export class FireFront{
 private root=new T.Group()
 private outer=new T.Group()
 private building?:T.Mesh
 private names?:T.Mesh<T.BufferGeometry,T.ShaderMaterial>
 private soot?:ReturnType<typeof marks>
 private cat?:Ribbons
 private current=-1
 constructor(private d:Display,private signs:FleetSigns){
  this.root.add(this.outer)
  d.scene.add(this.root)
 }
 private setup(c:Call){
  if(c.id===this.current)return
  this.building?.geometry.dispose()
  if(this.soot){
   this.soot.sheet.geometry.dispose()
   this.soot.sheet.material.dispose()
  }
  if(this.names){
   this.names.geometry.dispose()
   this.names.material.uniforms.atlas.value.dispose()
   this.names.material.dispose()
  }
  this.current=c.id
  this.outer.clear()
  const surface=new Batch(),words=new Batch()
  const {marks:s,mat}=facadeType(c.id,this.d,this.signs)
  details(c,surface,words,s)
  cordon(c,surface,words,s)
  this.building=this.d.model(surface,true);this.building.layers.set(SMALL)
  this.names=new T.Mesh(words.geometry(true),mat)
  this.names.layers.set(DETAIL)
  this.soot=marks(c,this.d)
  this.outer.add(this.building,this.names,this.soot.sheet)
  this.outer.position.set(c.wall.x,c.wall.y,c.wall.z)
  this.outer.rotation.y=-c.wall.yaw
 }
 freePrint(){
  this.names?.material.uniforms.atlas.value.dispose()
 }
 draw(a:FireShift|undefined,dt:number){
  this.root.visible=!!a&&dist2(this.d.camera.position,a.call.wall)<306**2
  if(!a||!this.root.visible)return
  this.setup(a.call)
  if(a.call.seats.some(q=>q.skin===1))this.cat??=new Ribbons(this.d,this.root)
  this.cat?.show(a,dt)
  this.soot!.sheet.material.uniforms.tick.value=a.clock
  for(const [j,p] of a.spots.entries())this.soot!.heat[j].set(p.heat,p.wet)
 }
}
