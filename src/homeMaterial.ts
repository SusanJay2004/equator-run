import * as T from 'three'
import {building105 as base,fixtures,high} from './apartment'
import {type UV,type V} from './geometry'
import {type Profile} from './save'
import {favourite} from './address'
import {views} from './postcards'
import {RNG,TAU} from './math'

export const A={
 base:0,light:5,metal:6,teak:7,tile:8,plaster:9,cloth:10,leaf:11,
 rug:12,print:13,poster:14,soil:15,fur:16,cane:17,glass:18,roof:19,
 carpet:20,wallpaper:21,shine:22
}
const vertexShader=`
 attribute vec3 tint;
 attribute float surface;
 varying vec3 rgb,n,world;
 varying vec2 tex;
 varying float id;
 void main(){
   vec4 p=modelMatrix*vec4(position,1.);
   world=p.xyz;
   n=normalize(mat3(modelMatrix)*normal);
   gl_Position=projectionMatrix*viewMatrix*p;
   rgb=tint;tex=uv;id=surface;
 }
`
const fragmentShader=`
 varying vec3 rgb,n,world;
 varying vec2 tex;
 varying float id;
 uniform sampler2D uHomeMap,uPost;
 #ifdef HARDWARE_PCF
 uniform highp sampler2DShadow uShadowTex;
 float compareAt(vec2 uv,float z){return texture(uShadowTex,vec3(uv,z));}
 #else
 uniform sampler2D uShadowTex;
 float compareAt(vec2 uv,float z){return step(z,texture2D(uShadowTex,uv).r);}
 #endif
 uniform vec3 uSun,uHorizon,uLight,uNest,uFeet,uPaws,uTint,uTrim;
 uniform float uShadows,uDay,uDusk,uTime,uWet,uRain,uFlash;
 uniform mat4 uShadowVP;
 float rand(vec2 q){vec3 j=fract(vec3(q.xyx)*.1031);j+=dot(j,j.yzx+33.33);return fract((j.x+j.y)*j.z);}
 float noise(vec2 q){
   vec2 i=floor(q),f=fract(q);f=f*f*(3.-2.*f);
   return mix(mix(rand(i),rand(i+vec2(1,0)),f.x),mix(rand(i+vec2(0,1)),rand(i+1.),f.x),f.y);
 }
 float shadow(float inside){
   if(uShadows<.5)return 1.-inside*.88;
   vec3 q=(uShadowVP*vec4(world,1.)).xyz*.5+.5;
   float z=q.z-.00036;
   if(any(greaterThan(abs(q-.5),vec3(.5))))return 1.;
   vec2 d=vec2(.00043,.00072),f=vec2(-d.y,d.x);
   return .25*(compareAt(q.xy+d,z)+compareAt(q.xy-d,z)+compareAt(q.xy+f,z)+compareAt(q.xy-f,z));
 }
 float edge(vec2 p,float w){
   vec2 d=.5-abs(fract(p)-.5);
   return smoothstep(.0,w+min(.28,.69*length(fwidth(p))),min(d.x,d.y));
 }
 float glow(vec3 d){return 1./(1.+dot(d,d));}
 void main(){
   vec3 p=world-uNest,N=normalize(n),v=normalize(cameraPosition-world),c=rgb;
   if(dot(N,v)<-.1)N=-N;
   float dist=length(cameraPosition-world);
   float inside=(1.-smoothstep(7.822,8.229,abs(p.x+2.7)))*(1.-smoothstep(7.432,7.769,abs(p.z-1.8)))*(1.-smoothstep(3.33,3.52,p.y));
   float sh=shadow(inside),noon=uDay,night=1.-noon;
   vec2 st=abs(N.y)>.638?p.xz:vec2(abs(N.x)>.638?p.z:p.x,p.y);
   vec2 uv=vec2(.5+p.x/64.,.5-p.z/28.);
   vec3 atlas=texture2D(uHomeMap,uv).rgb;
   float occlusion=1.-(1.-atlas.r)*(1.-smoothstep(.01,.731,p.y));
   vec2 foot=(p.xz-uFeet.xz)*vec2(1.06,.87),paw=(p.xz-uPaws.xz);
   float crew=exp(-dot(foot,foot)*5.37)*uFeet.y+exp(-dot(paw,paw)*23.3)*uPaws.y;
   occlusion*=1.-.524*crew*(1.-smoothstep(.0,.185,p.y));
   vec3 reflection=reflect(-v,N);
   float spec=.011,emissive=0.;
   float sunlight=max(0.,dot(N,uSun))*sh;
   float down=max(0.,-N.y);
   float near=1.-smoothstep(8.,27.,dist);
   float detail=near*(noise(st*223.)-.5);
   int kind=int(floor(id+.5));
   if(kind==5){emissive=.978+.332*night;}
   else if(kind==6){spec=.474;c*=1.11-.28*abs(dot(v,N))+.127*detail;}
   else if(kind==7){
     vec2 a=st.yx*vec2(.634,5.243);
     a.x+=rand(vec2(floor(a.y),.411))*.872;
     float knot=noise(st*vec2(6.1,1.236));
     float bark=noise(vec2(st.x*65.+1.22*knot,st.y*5.2));
     float grain=sin(st.x*219.+knot*9.+6.*bark);
     c*=.854+.236*rand(floor(a))+.143*(bark-.5)+near*(.043*grain+.11*detail);
     c*=.744+.256*edge(a,.049);
     spec=.117;
   }else if(kind==8||kind==19){
     vec2 a=st*(kind==19?1.277:2.397);
     c*=.951+.084*rand(floor(a))+.135*detail;
     c*=.7+.3*edge(a,.026);
     spec=kind==8?.181:.049+.171*uWet;
   }else if(kind==9||kind==21){
     c*=.974+.068*noise(st*5.)+.095*detail;
     if(kind==21){
       vec2 q=fract(st*2.8)-.5;
       float r=length(q);
       float rosette=abs(r-.21-.093*cos(atan(q.y,q.x)*4.));
       c=mix(c,uTrim,(1.-smoothstep(.011,.037,rosette))*.144);
     }
   }else if(kind==10||kind==16||kind==20){
     float ridges=sin(dot(st,vec2(1.55,.84))*137.);
     c*=1.+.153*detail+.036*ridges*near;
     if(kind==16)c*=.913+.124*smoothstep(-.74,.27,sin(st.x*28.+.72*sin(21.*p.y)));
     if(kind==20)c=mix(c,uTint,.377*(1.-edge(st*2.7,.063)));
   }else if(kind==11){
     c*=.917+.225*noise(st*8.27)+.098*detail;
     spec=.062;
   }else if(kind==12||kind==13||kind==14){
     c*=texture2D(uPost,tex).rgb;
     if(kind==14){emissive=.256;spec=.074;}
     else c*=1.+.13*detail;
   }else if(kind==15)c*=.701+.537*noise(st*73.);
   else if(kind==17){
     vec2 a=vec2(st.x+st.y,st.x-st.y)*47.;
     c*=.916+.144*sin(a.x)*sin(a.y)*near+.099*detail;
   }else if(kind==18){spec=.47;c=mix(c,uHorizon,.243+.433*pow(1.-abs(dot(v,N)),3.));}
   else if(kind==22){spec=.383;emissive=.231;}
   else c*=1.+.069*detail;
   vec3 amb=mix(vec3(.254,.29,.453),vec3(.655,.723,.779),noon)+vec3(.11,.069,.037)*uDusk;
   amb*=.794+.187*N.y+.115*N.x-.043*N.z;
   vec3 sun=uLight*(.677*noon+.192*uDusk)*(1.-.759*uRain)*sunlight;
   vec3 local=vec3(1.,.741,.48);
   float pool=atlas.g*(.341+.386*night)*(.82+.32*N.y);
   float gold=glow((p-vec3(-5.4,1.475,8.2))*1.792)+glow((p-vec3(-5.819,1.313,-4.71))*1.542)+
      glow((p-vec3(4.4,1.437,1.554))*2.379)+glow((p-vec3(-2.17,1.423,-4.96))*1.721);
   vec3 bounced=(vec3(.098,.075,.053)+vec3(.182,.131,.084)*night)*inside;
   bounced+=local*(pool+gold*.647)+vec3(.22,.361,.482)*atlas.b;
   vec3 light=amb*(1.-.226*inside)+sun+bounced+uFlash*.28;
   float specular=(.522*sh*pow(max(0.,dot(reflection,uSun)),26.)+.45*pow(1.-abs(dot(N,v)),3.));
   specular+=smoothstep(.13,.86,reflection.y)*(.324*pool+.179*gold+.313*atlas.b);
   vec3 result=occlusion*(light*c+specular*spec)+emissive*c;
   result+=.13*night*vec3(.47,.7,1.)*pow(1.-abs(dot(N,v)),4.);
   result=mix(result,uHorizon,.72*smoothstep(46.,469.,dist));
   gl_FragColor=vec4(max(result,vec3(0.)),1.);
 }
`

// Bake contact shadows, light pools and cool edge lighting once, even on
// devices that do not render the city sun shadow map.
function irradiance(){
 const w=1024,h=448,pixels=new Uint8Array(w*h*4)
 for(let i=0;i<pixels.length;i+=4)pixels[i]=pixels[i+3]=255
 const rect=(x:number,z:number,a:number,b:number,blur:number,channel:number,level:number)=>{
  x=(32+x)*16;z=(14-z)*16;a*=8;b*=8;blur*=16
  const left=Math.max(0,Math.floor(x-a-blur*2.41)),top=Math.max(0,Math.floor(z-b-blur*2.41))
  const right=Math.min(w,x+a+blur*2.41),bottom=Math.min(h,z+b+blur*2.41)
  for(let j=top;j<bottom;j++)for(let i=left;i<right;i++){
   const dx=Math.max(0,Math.abs(i+.5-x)-a),dz=Math.max(0,Math.abs(j+.5-z)-b),p=(j*w+i)*4+channel
   const power=level*Math.exp(-(dx*dx+dz*dz)/(blur*blur))
   if(channel)pixels[p]=Math.min(255,pixels[p]+power*255)
   else pixels[p]*=1-power
  }
 }
 for(const f of fixtures){
  rect(f.x,f.z,f.w*.876,f.d*.876,.269,0,.284)
  rect(f.x,f.z,f.w*.983,f.d*.983,.096,0,.272)
 }
 for(const [x,z,r]of [[-7.61,5.186,2.659],[1.741,6.527,2.416],[-7.366,-3.631,2.525],[-2.286,-4.178,2.126],[2.167,-1.327,2.27],[3.927,4.571,2.7],[12.96,4.48,3.41],[7.3,4.15,2.627],[13,10.439,2.68],[21.41,4.446,4.75],[-17.62,3.5,4.4],[-20.141,-1.754,4.324],[-11.52,8,2.47],[-5.43,8.23,1.12],[-9.44,-4.68,1.856],[-8.453,2.38,1.34]])rect(x,z,0,0,r,1,.734)
 rect(-4.369,1.666,.1,.12,1.43,1,.683)
 rect(-9.848,5.47,.5,2.274,1.641,2,.688)
 rect(-1.527,9.512,4.37,.6,2.317,2,.583)
 rect(-2.23,-5.642,1.67,.6,1.917,2,.427)
 rect(22,-5.612,.2,4.17,2.11,2,.374)
 const t=new T.DataTexture(pixels,w,h)
 t.magFilter=t.minFilter=T.LinearFilter;t.needsUpdate=true;return t
}

export function artUV(i:number):UV{
 const u=i%4*.25,v=.75-Math.floor(i/4)*.25
 return [u+.001,v+.001,u+.249,v+.249]
}
const ink='#133942',linen='#fff4d1',sun='#ffad60',red='#db603a',green='#28847a'
type Pen=CanvasRenderingContext2D
function print(g:Pen,i:number,draw:()=>void){
 g.save()
 g.translate(i%4*512,Math.floor(i/4)*256)
 g.beginPath();g.rect(0,0,512,256);g.clip()
 draw();g.restore()
}
function paint(g:Pen,i:number,label=''){
 print(g,i,()=>{
  const ground=(c:string)=>{g.fillStyle=c;g.fillRect(0,0,512,256)}
  const box=(x:number,y:number,w:number,h:number,c:string)=>{g.fillStyle=c;g.fillRect(x,y,w,h)}
  const disk=(x:number,y:number,r:number,c:string)=>{g.beginPath();g.arc(x,y,r,0,TAU);g.fillStyle=c;g.fill()}
  const type=(x:number,y:number,text:string,size:number,c=linen,bold=800)=>{
   g.fillStyle=c;g.font=bold+' '+size+'px "Microsoft YaHei",sans-serif';g.fillText(text,x,y,472-x)
  }
  const r=new RNG(13238+i)
  if(i===0||i===7||i===8){
   const dark=i===7
   ground(dark?'#261339':'#f98852');disk(351,115,91,dark?'#ae82f9':'#ffde81')
   for(let row=0;row<3;row++){
    for(let k=-13;k<513;){
     const h=r.range(12,76)*(1-row*.153),w=r.range(15,36),dy=172+row*14
     box(k,dy-h,w,h+41,[dark?'#5b388a':'#df6547',dark?'#191d5a':'#994456',ink][row])
     for(let v=0;v<h-8;v+=8)for(let u=4;u<w-6;u+=7)if(r.chance(.44))box(k+u,dy-h+4+v,4,3,sun)
     k+=w
    }
   }
   for(let k=0;k<3;k++)box(302+k*32,85,24,117,ink)
   box(286,79,124,12,ink);disk(286,85,6,ink)
   box(0,202,512,54,dark?'#161d47':green)
   for(let k=0;k<57;k++)box(r.range(8,491),r.range(206,257),r.range(16,64),2,k%4?'#80c6b4':sun)
   type(25,43,label||'新 加 坡',37,linen);type(26,70,i===7?'AFTER HOURS  •  00.01':'S I N G A P O R E',16)
   type(26,239,i===7?'EQUATOR RUN    /    FM  100.1':'01° 17′ N    •    103° 51′ E',16)
  }else if(i===1||i===9||i===15){
   const colors=i===1?[ink,'#1b5a60',red,sun,linen]:i===9?[red,'#ad442f',green,sun,linen]:[green,ink,sun,linen,'#db8575']
   ground(colors[0])
   for(let k=0;k<5;k++){
    const d=k*4+3
    box(d,d,512-2*d,256-2*d,colors[k===4?1:[4,0,2,3][k]])
   }
   for(let row=-1;row<=1;row++)for(let col=-3;col<=3;col++){
    const x=256+69.5*col,y=128+68*row
    g.save();g.translate(x,y);g.rotate(TAU/8)
    for(let j=0;j<4;j++){g.rotate(TAU/4);box(0,0,20,20,colors[3]);box(4,4,11,11,colors[2]);disk(23,0,6,colors[4]);disk(23,0,3,colors[1])}
    disk(0,0,11,colors[0]);disk(0,0,7,colors[4]);g.restore()
   }
  }else if(i===2||i===3){
   ground(i===2?ink:green)
   for(let k=0;k<3;k++)box(26,25+k*5,459,2,sun)
   type(26,142,i===2?'南 窗':'1 0 5',101);type(27,188,i===2?'SOUTH WINDOW    /    19':'BLK   105    •    TOA PAYOH',29,sun)
   type(28,225,i===2?'STUDIO    •    01° N':'ROOF GARDEN    /    19 ↑',19)
   disk(424,103,41,'#f2b442');disk(425,94,24,red)
   for(let k=0;k<4;k++)box(386,103+k*9,76,4,i===2?ink:green)
  }else if(i===4||i===5||i===6){
   ground([green,red,ink][i-4])
   type(34,89,['香 兰','小 米 椒','酸 柑'][i-4],68)
   type(35,148,['PANDAN','CHILLI','CALAMANSI'][i-4],36,sun)
   box(41,177,437,3,linen)
   type(36,219,'B E D    0'+(i-3)+'     /     1 0 5',21)
  }else if(i===10){
   ground(ink);box(16,19,480,216,'#1e454e')
   disk(108,111,76,'#182832');disk(108,111,30,red);disk(108,111,9,linen)
   for(let k=0;k<32;k++){
    const h=r.range(4,43);box(198+k*9,94-h,6,h*2,k%5?sun:linen)
   }
   type(203,187,'S T R A I T S    /    01',22);type(35,223,'ON AIR     •     SOUTH WINDOW RADIO',17,sun)
  }else if(i===11){
   ground('#fbdf99');disk(357,131,93,'#fc985b')
   for(let k=0;k<30;k++){
    g.save();g.translate(121,265);g.rotate(r.range(-.9,.7))
    const size=r.range(90,189)
    g.fillStyle=r.pick([ink,green,'#50834d']);g.beginPath();g.ellipse(0,-size*.6,19,size*.58,0,0,TAU);g.fill();g.restore()
   }
   type(282,137,'NANYANG',40,ink);type(284,169,'K O P I    T I A M',19,ink)
  }else if(i===12||i===13){
   ground(i===12?'#ffe1b4':ink)
   for(let k=0;k<6;k++)for(let j=0;j<4;j++){
    const x=41+k*86,y=32+j*64,c=[ink,green,red,sun,linen][(k+j)%5]
    disk(x,y,27,c);disk(x,y,20,'#62ad8d');disk(x,y,16,linen)
    for(let k=0;k<8;k++){const a=k/8*TAU;disk(x+9*Math.cos(a),y+9*Math.sin(a),4,c)}
   }
  }else{
   ground('#15365a');box(0,145,512,111,green)
   disk(107,71,49,sun);type(198,72,'EAST COAST',37);type(200,104,'THE PROMENADE',18)
   for(let k=0;k<124;k++)box(r.range(0,512),r.range(145,256),r.range(1,35),3,'#80c89a')
   for(let k=0;k<4;k++){
    const x=45+k*133,y=r.range(150,221)
    g.fillStyle=linen;g.beginPath();g.moveTo(x,y);g.lineTo(x+36,y-62);g.lineTo(x+36,y);g.fill()
    box(x-9,y+2,61,6,red)
   }
  }
 })
}

export class HomeMaterial{
 mat:T.ShaderMaterial
 private image=document.createElement('canvas')
 private tex:T.CanvasTexture
 private src=''
 constructor(d:{uniforms:Record<string,T.IUniform>},private readonly tileArt:string){
  this.image.width=2048;this.image.height=1024
  for(let i=0;i<16;i++)paint(this.image.getContext('2d')!,i)
  this.tex=new T.CanvasTexture(this.image)
  this.tex.anisotropy=4
  this.mat=new T.ShaderMaterial({
   uniforms:{...d.uniforms,uHomeMap:{value:irradiance()},uPost:{value:this.tex},
    uNest:{value:new T.Vector3(base.x,high,base.z)},uFeet:{value:new T.Vector3()},uPaws:{value:new T.Vector3()},
    uTint:{value:new T.Vector3()},uTrim:{value:new T.Vector3()}},
   vertexShader,fragmentShader,side:T.DoubleSide
  })
 }
 finish(tint:V,trim:V){
  this.mat.uniforms.uTint.value.set(...tint)
  this.mat.uniforms.uTrim.value.set(...trim)
 }
 private porcelain=-1
 private mountPanels(a:Profile){
  const mask=a.ceramics.reduce((mask,t,i)=>t.solved?mask|(1<<i):mask,0)
  if(mask===this.porcelain)return
  this.porcelain=mask
  const g=this.image.getContext('2d')!
  paint(g,11);this.tex.needsUpdate=true
  if(!mask)return
  const atlas=new Image()
  atlas.onload=()=>{
   if(mask!==this.porcelain)return
   const ids=[0,1,2].filter(i=>mask&(1<<i))
   const n=ids.length,side=n===3?154:222,size=atlas.width/3
   print(g,11,()=>{
    g.fillStyle='#23443f';g.fillRect(0,0,512,256)
    for(const inset of [5,10]){
     g.strokeStyle=inset===5?'#e8b35c':'#9e7654'
     g.lineWidth=inset===5?2:1
     g.strokeRect(inset,inset,512-inset*2,256-inset*2)
    }
    for(const x of [19,493]){
     g.beginPath()
     for(let y=20;y<237;y+=12){g.moveTo(x-4,y);g.lineTo(x,y+4);g.lineTo(x+4,y)}
     g.stroke()
    }
    if(n===1)for(const x of [82,430]){
     for(const d of [34,25,13,9]){
      g.save();g.lineWidth=d===34?2:1;g.strokeStyle='#d6a350'
      g.translate(x,128);g.rotate(Math.PI/4);g.strokeRect(-d,-d,d*2,d*2)
      g.restore()
     }
    }
    ids.forEach((id,i)=>{
     const x=256+(i-(n-1)/2)*(side+8)-side/2,y=(256-side)/2
     g.fillStyle='#e5b071';g.fillRect(x-2,y-2,side+4,side+4)
     g.drawImage(atlas,size*id,0,size,atlas.height,x,y,side,side)
    })
   })
   this.tex.needsUpdate=true
  }
  atlas.src=this.tileArt
 }
 gallery(a:Profile){
  this.mountPanels(a)
  const i=favourite(a),src=a.pictures[i]||''
  if(src===this.src)return
  this.src=src
  const g=this.image.getContext('2d')!
  paint(g,0,views[i]?.name)
  this.tex.needsUpdate=true
  if(!src)return
  const img=new Image()
  img.onload=()=>{
   if(src!==this.src)return
   g.drawImage(img,0,0,512,256)
   this.tex.needsUpdate=true
  }
  img.src=src
 }
}
