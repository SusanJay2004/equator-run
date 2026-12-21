import * as T from 'three'
import {Display,PLAYER,SMALL} from './render'
import {Variant} from './seams'
import {contestants,cut,palette,selection,tops} from './wardrobe'
import {watchLights} from './watchLights'
import {design,mainLook,npcLook,staffLook,patrolLook,Garment} from './silhouette'
import {guestLook} from './guests'

const stride=48,capacity=384
const vertex=`
attribute float joint;
attribute float row;
attribute float surface;
attribute vec3 tint;
uniform sampler2D rig;
uniform float uTime;
varying vec3 vCol,vNormal,vPos;
varying vec2 vUV;
varying float vId,high;
vec4 fetch(int column){return texelFetch(rig,ivec2(column,int(row)),0);}
void main(){
 int j=int(joint),index=j*3,kind=int(surface+.5);
 vec4 a=fetch(index),b=fetch(index+1),c=fetch(index+2);
 vec4 config=fetch(46);
 vec3 p=position;
 if(j==1){
  float jaw=fetch(47).w*(1.-smoothstep(.032,.066,p.y))*(1.-smoothstep(-.11,-.038,p.z));
  p.y-=jaw*.011;
  p.z+=jaw*.002;
  if(kind==10&&p.y<.04&&abs(p.x)<.024)p.y-=jaw*.0046;
  // The lids close against the centre line, with a separate phase per face.
  if(kind==5||kind==13)p.y=.107+(p.y-.107)*config.z;
  if(kind==6)p.y=.107+(p.y-.107)*config.z;
  if(kind==2||kind==12){
   float longHair=smoothstep(.1,.17,p.z)+.48*(1.-smoothstep(.02,.13,p.y));
   p.x+=longHair*(.006+.009*config.w)*sin(8.2*uTime+config.y+14.*p.y);
   p.z+=.027*config.w*longHair;
  }
 }
 if(j==0){
  vec4 stretch=fetch(47);
  p.x*=stretch.x;
  p.z*=stretch.y;
 }
 if(j>1&&j<10&&j!=4&&j!=5&&j!=8&&j!=9)p.x*=fetch(47).z;
 vec4 inputPoint=vec4(p,1.);
 vPos=vec3(dot(a,inputPoint),dot(b,inputPoint),dot(c,inputPoint));
 vNormal=vec3(dot(a.xyz,normal),dot(b.xyz,normal),dot(c.xyz,normal));
 vCol=tint;
 if(tint.r==0.&&abs(tint.g-.003921569)<.0001&&tint.b<.038){
  vCol=fetch(36+int(tint.b*255.+.5)).rgb;
 }
 vId=surface;
 vUV=uv;
 high=vPos.y-config.x;
 gl_Position=projectionMatrix*viewMatrix*vec4(vPos,1.);
 // Remove the head only for the eye-level camera. Keep it in the sun pass.
 if(j==1&&fetch(47).w<0.&&distance(cameraPosition,vPos)<1.53)gl_Position=vec4(2.,2.,2.,1.);
}`
const fragment=watchLights+`
uniform sampler2D uStreet;
uniform vec4 uClub;
uniform vec3 uSun,uLight,uHorizon,uCar,uHeading;
uniform float uDay,uDusk,uFlash,uRain,uTime,uAlert;
varying vec3 vCol,vNormal,vPos;
varying vec2 vUV;
varying float vId,high;
void main(){
 vec3 v=cameraPosition-vPos;
 float d=length(v);
 v=normalize(v);
 vec3 n=normalize(vNormal);
 int id=int(vId+.5);
 vec3 col=vCol;
 float ndv=max(0.,dot(v,n)),upper=.5+.5*n.y;
 float sheen=pow(max(0.,1.-ndv),3.);
 vec3 street=texture2D(uStreet,(vPos.xz+1152.)/vec2(3744.,3456.)).rgb*(.48+.56*uDusk-.41*uDay)*(1.-smoothstep(3.,12.,vPos.y));
 float key=max(0.,dot(n,vec3(-.5,.68,-.529)));
 float bounce=max(0.,dot(n,vec3(.355,.24,.898)));
 float sun=max(0.,dot(n,uSun))*(.38*uDay+.3*uDusk)*(1.-uRain*.6);
 vec3 light=vec3(.23,.216,.223)+upper*vec3(.219,.293,.373)+uDay*.136+uFlash*.33;
 light+=sun*uLight+key*vec3(.353,.284,.258)+bounce*vec3(.16,.187,.206)+street*.438;
 if(abs(vPos.x-326.)<44.79&&abs(vPos.z-567.5)<61.443&&vPos.y<26.){
  if(vPos.y<4.25&&vPos.z<535.)light+=vec3(.436,.244,.089)*(.6+upper);
  if(vPos.y>19.9){
   vec3 colour=mix(vec3(.187,.874,.97),vec3(.958,.145,.236),.5+.5*sin(uTime*3.+vPos.x*.617+vPos.z*.72));
   light+=colour*(.213+.522*sheen+.166*key);
  }else light+=vec3(.092,.181,.22)*upper;
 }
 if(abs(vPos.x+134.6)<13.28&&abs(vPos.z+184.14)<13.61&&vPos.y<6.264){
  float sweep=.5+.5*sin(uClub.x*.786+vPos.z*.476+vPos.x*.234);
  float keyLight=pow(max(.0,dot(n,normalize(vec3(.573,.677,1.)))),2.);
  vec3 hue=mix(vec3(.116,.624,1.),vec3(.993,.081,.293),sweep);
  light=light*.669+hue*(.411+.412*keyLight+.537*sheen+.319*uClub.w)*(.68+.51*uClub.z);
  light+=vec3(.248,.031,.264)*(.641+1.337*sheen);
 }
 vec3 diff=col*light;
 float fill=1.-smoothstep(.74,2.2,d);
 diff+=fill*col*(vec3(.177,.122,.083)*(.25+.75*ndv)+vec3(.106,.188,.236)*sheen);
 float nearness=1.-smoothstep(6.,15.,d);
 vec3 edge=mix(vec3(.256,.459,.65),vec3(1.,.616,.32),clamp(.53+.57*n.x,0.,1.));
 float glint=max(0.,dot(reflect(-v,n),vec3(-.405,.761,.503)));
 float tex=sin(vUV.x*601.)*sin(vUV.y*435.);
 if(id==1||id==10){
  diff+=vec3(.12,.033,.019)*(.26+.74*sheen)*(.44+upper);
  diff+=vec3(.13,.093,.08)*pow(glint,17.)*nearness;
  float rose=sin(3.14159*clamp(1.-abs(vUV.x-.077)/.041,0.,1.)*.5);
  diff*=1.-.099*rose*nearness*vec3(.08,.68,.45);
 }else if(id==2||id==12){
  float lock=sin(vUV.x*238.37+.53*sin(vUV.y*13.1));
  float wisp=sin(vUV.x*757.+.91*cos(vUV.y*9.3+vUV.x*19.45));
  float brush=1.-smoothstep(.001,.022,fwidth(vUV.x));
  float comb=.48+.28*lock+.24*wisp;
  diff+=vec3(.085,.093,.126)*pow(max(0.,key),6.)*upper;
  diff+=vec3(.27,.183,.21)*comb*brush*nearness*(.128+.377*pow(upper,3.)+.341*sheen);
  diff+=vec3(.086,.048,.056)*pow(glint,6.)*nearness;
  if(id==12)diff+=vec3(.037,.021,.018);
 }else if(id==0||id==8){
  float fw=length(fwidth(vUV));
  float folds=sin(vUV.x*91.+vUV.y*29.)*sin(vUV.y*35.)*.037;
  diff*=1.+nearness*(folds+tex*.073*(1.-smoothstep(.001,.009,fw)));
  diff+=vec3(.034,.042,.061)*pow(key,8.)*nearness;
  if(id==8)diff+=vec3(.04,.031,.018)*upper;
 }else if(id==5||id==11||id==13){
  diff=col*(.63+.213*key);
 }else if(id==4||id==9){
  diff+=col*(.18+glint*glint*.56)+pow(glint,42.)*.65;
  if(id==9)diff+=vec3(.045,.114,.126)*smoothstep(.25,.6,upper);
 }else if(id==6)diff=col*1.4;
 diff+=edge*sheen*(.055+.134*upper+.071*uDusk);
 diff*=.66+.34*smoothstep(.0,.61,high);
 vec3 local=vPos-uCar;
 float along=dot(local,uHeading);
 float line=length(local-uHeading*along);
 diff+=col*(.55-.44*uDay)*smoothstep(.0,3.,along)*(1.-smoothstep(18.,41.,along))*(1.-smoothstep(2.,6.+.33*along,line));
 if(uAlert>.01)diff+=(.135+.62*col+.16*sheen)*responseLight(vPos,n,uTime,uDay);
 gl_FragColor=vec4(mix(diff,uHorizon,clamp((d-31.)*(.00089+.0004*uRain),0.,.26)),1.);
}`

class CastGroup{
 rows=new T.InstancedBufferAttribute(new Float32Array(capacity),1)
 object:T.Mesh<T.InstancedBufferGeometry>
 n=0
 tris:number
 constructor(d:Display,m:T.ShaderMaterial,q:Variant,packet?:Garment){
  const geo=design(q,packet)
  this.tris=geo.index!.count/3
  geo.setAttribute('row',this.rows.setUsage(T.DynamicDrawUsage))
  const o=this.object=new T.Mesh(geo,m)
  o.frustumCulled=false;o.layers.set(q.player?PLAYER:SMALL);o.visible=false
  d.scene.add(o)
 }
 close(){
  this.object.visible=this.n>0
  this.object.geometry.instanceCount=this.n
  if(this.n>0)this.rows.needsUpdate=true
 }
}

export class Cast{
 private data=new Float32Array(stride*capacity*4)
 private tex=new T.DataTexture(this.data,stride,capacity,T.RGBAFormat,T.FloatType)
 readonly mat:T.ShaderMaterial
 private groups=new Map<number,CastGroup>()
 packets=new Map<number,Garment>()
 private start=0
 private clock=0
 count=0;triangles=0
 stats=[0,0,0]
 constructor(private d:Display){
  this.mat=new T.ShaderMaterial({
   uniforms:{...d.uniforms,rig:{value:this.tex}},
   vertexShader:vertex,fragmentShader:fragment,side:T.DoubleSide
  })
  // The sun pass needs the same animated vertices as the colour pass.
  // No scene or shadow attachment is sampled by the character shader.
  this.mat.allowOverride=false
 }
 begin(t:number){
  for(const g of this.groups.values())g.n=0
  this.count=this.triangles=0;this.clock=t;this.stats.fill(0)
 }
 private slot(id:number,look:()=>Variant,swatch:number[],seed:number,y:number,speed:number,build:number,level:number){
  let g=this.groups.get(id)
  if(!g){
   g=new CastGroup(this.d,this.mat,look(),this.packets.get(id))
   this.groups.set(id,g);this.packets.delete(id)
  }
  g.rows.setX(g.n++,this.count)
  this.triangles+=g.tris;this.stats[level]++
  const a=this.data
  this.start=stride*4*this.count++
  let i=this.start+36*4
  for(const c of swatch){
   a[i++]=((c>>>16)&255)/255;a[i++]=((c>>>8)&255)/255;a[i++]=(c&255)/255;a[i++]=1
  }
  const f=(this.clock+seed*.17)%(3.36+(seed%6)*.317)
  a[i++]=y;a[i++]=seed%613;a[i++]=Math.min(1,Math.abs(f-.092)/.081);a[i++]=Math.min(speed/5,1)
  a[i++]=1+build*.82;a[i++]=1+build;a[i++]=1+build*.63;a[i]=0
 }
 player(kit:number,foe:number,y:number,speed:number,head=false){
  this.slot(1200+(foe?foe+256:kit),()=>mainLook(kit,foe),foe?contestants[foe-1]:selection(kit).swatch,119+foe,y,speed,0,2)
  if(head)this.data[this.start+47*4+3]=-1
 }
 swimmer(id:number,color:number,speed:number){
  const femme=id===0||id===2||id===3
  const swatch=[color,0xfff3df,0x40edfa,0x102030,0x1a2b44,0xac513e,0x221e1d,[0xc88458,0xb77247,0xe3a67e,0xe59862,0xf7be8a,0xb56b45][id],0xb63a2f,0x182126]
  this.slot(2120+(femme?1:0),()=>({design:44,style:0,top:0,player:true,fight:false,level:2,femme}),swatch,8755+id*91,.19,speed,0,2)
 }
 badminton(id:number,y:number,speed:number,near:boolean){
  const swatches=[
   [0x14716f,0xfff5d5,0xc6f351,0x1a3744,0x152436,0xffede1,0x231c26,0xe2a175,0xb7404b,0xe97824],
   [0xde4a27,0xffad31,0xf8f4cd,0x173656,0x202742,0xf0e5c9,0x262537,0xd3905b,0xa94c43,0xe9dbb7],
   [0x6c388f,0xa45cac,0x8ffffa,0x26374a,0x273246,0xf7ffda,0x342034,0xf3ba8b,0xae4348,0xc4e957],
   [0x2e50b1,0x5c99dd,0xffcd20,0x182831,0x211f35,0xabe9d5,0x191d23,0x985133,0x83352e,0xbbe06a]
  ]
  this.slot(2010+id+(near?0:4),()=>({femme:id===0||id===2,style:[1,0,2,0][id],top:4,player:near,fight:false,level:near?2:1,design:id}),
   swatches[id],5923+id*77,y,speed,id===1?.052:0,near?2:1)
 }
 passenger(id:number,swatch:number[],y:number,speed:number,speaking=0){
  this.slot(1500+id,()=>guestLook(id),swatch,317+id*13,y,speed,0,2)
  this.data[this.start+47*4+3]=speaking
 }
 neighbour(id:number,speaking:number){
  const colors=[
   [0xf7dba4,0x2d7373,0xd54721,0x543319,0x385461,0x252321,0x261b13,0xcf8b56,0x7f3526,0xfff2cb],
   [0xb92729,0xfad7b7,0xffb433,0x2b1520,0x38334d,0x27222c,0x342021,0xf0b08f,0xa63531,0xc21b41],
   [0x215979,0xd6ddda,0x989e9b,0x2d1c1a,0x242833,0x412f21,0xb0ab9f,0xd49166,0x774031,0xd2b56d]
  ][id]
  this.slot(1810+id,()=>({femme:id===1,style:[0,1,10][id],top:[0,3,2][id],player:true,fight:false,level:2,design:31+id}),colors,113+id*11,.183,0,id===2?.063:id===0?.054:0,2)
  this.data[this.start+47*4+3]=speaking
 }
 swift(id:number,y:number,speed:number){
  const unit=id>=6
  const swatch=palette(1006+id*13,id%12).slice()
  if(unit)swatch.splice(0,7,0x1b2b3c,id===6?0xf4eddb:0xffad22,0xd5ef45,0x1a222a,0x27323b,0x1a2331,0x201d1b)
  else{
   swatch[0]=[0x188789,0x955324,0x893424,0x375188,0xbc5371,0xe35922][id]
   swatch[1]=0xf4e5c8
   if(id===0||id===4)swatch[6]=0xc2b9a3
  }
  const femme=id===3||id===4||id===5||id===8
  this.slot(2420+id,()=>({femme,top:unit?1:[2,2,1,0,2,4][id],style:unit?0:[10,0,0,2,3,1][id],player:true,
   fight:false,level:2,design:unit?46:47}),swatch,106+id*7,y,speed,unit?.039:0,2)
 }
 patrol(id:number,y:number,speed:number,distance:number){
  const level=distance<18**2?2:1,femme=id%2===1
  const colors=palette(907+id*18,id%12).slice()
  colors.splice(0,7,0x224569,0x18354c,0xc7f379,0x141e31,0x1f3449,0x131824,0x231c25)
  this.slot(1700+level*2+(femme?1:0),()=>patrolLook(femme,level),colors,74+id,y,speed,.091,level)
 }
 citizen(seed:number,tint:number,distance:number,y:number,speed:number,staff=false){
  if(this.count>=capacity)return false
  const q=this.d.quality
  const item=cut(seed),level=distance<[7,10,14][q]**2&&this.stats[2]<[6,12,19][q]?2:
   distance<[22,31,43][q]**2&&this.stats[1]<58?1:0
  const build=((seed%13)/12-.43)*.214
  if(staff){
   const style=palette(seed,tint).slice()
   style[0]=0xffedce;style[1]=tops[tint%12];style[2]=0xf8b745
   const femme=seed%2===1
   this.slot(400+level*2+(femme?1:0),()=>staffLook(femme,level),style,seed,y,speed,build,level)
  }else this.slot(item+level*32,()=>npcLook(item,level),palette(seed,tint),seed,y,speed,build,level)
  return true
 }
 write(j:number,m:T.Matrix4){
  const offset=this.start+j*12,a=this.data,e=m.elements
  for(let k=0;k<3;k++){
   const i=offset+4*k
   a[i]=e[k];a[i+1]=e[k+4];a[i+2]=e[k+8];a[i+3]=e[k+12]
  }
 }
 end(){
  for(const g of this.groups.values())g.close()
  if(this.count)this.tex.needsUpdate=true
 }
}
