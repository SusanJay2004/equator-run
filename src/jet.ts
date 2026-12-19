import * as T from 'three'
import {Batch,S,V,Ink,between} from './geometry'
import {Display,SMALL} from './render'
import {airlinerAt,jetStand} from './airfield'
import {abs,clamp,cos,dist2,offset,sin,smooth,TAU} from './math'
import {markUV} from './marks'
const metal=0x75808c,trim=0xafbdca,white=0xebeae4,ink=0x0e2230,navy=0x0e3857,blue=0x1f6fa1,aqua=0x139f9d,yellow=0xffab36,red=0xff351d
const pi=Math.PI
function body(b:Batch){
 const rings=[
  [-15.15,.061,2.95],[-14.96,.47,2.987],[-14.52,.972,3.08],[-13.66,1.438,3.144],[-12.57,1.74,3.254],[-10.9,1.891,3.39],[-8.7,1.92,3.41],
  [7.96,1.92,3.41],[10.71,1.67,3.65],[12.59,1.33,3.93],[14.59,.873,4.246],[16.41,.335,4.42],[16.82,.04,4.49]
 ]
 const n=24
 const point=(j:number,i:number):V=>{
  const [z,r,y]=rings[j],a=i*TAU/n
  return [r*cos(a),y+sin(a)*r*1.051,z]
 }
 for(let i=0;i<n;i++)for(let j=0;j<rings.length-1;j++){
  const c=i===16||i===17||i===18||i===19?navy:i===15||i===20?aqua:i===14||i===21?yellow:white
  b.quad(point(j,i),point(j,i+1),point(j+1,i+1),point(j+1,i),c,S.paint)
 }
 b.tube([0,4.91,9.04],[0,4.88,13.76],.514,blue,S.paint,10,.27)
 b.oval(0,5.474,.83,.122,.091,.136,red,S.red)
 b.oval(0,1.336,-.8,.122,.091,.136,red,S.red)
 b.box(0,5.49,-5.61,.1,.408,.456,trim)
 for(const s of [-1,1]){
  b.quad([.031*s,3.517,-14.489],[1.087*s,3.49,-13.979],[1.174*s,4.32,-13.143],[.04*s,4.366,-13.705],ink,S.window)
  b.quad([1.123*s,3.493,-13.954],[1.658*s,3.512,-13.04],[1.493*s,4.305,-12.523],[1.21*s,4.328,-13.094],ink,S.window)
  b.quad([1.701*s,3.523,-12.972],[1.79*s,3.633,-12.52],[1.599*s,4.214,-12.05],[1.538*s,4.292,-12.488],ink,S.window)
  const low:V=[s*.193,4.46,8.63],end:V=[s*.127,4.362,15.37],tip:V=[s*.051,10.24,16.87],nose:V=[s*.051,10.24,14.56]
  b.quad(low,end,tip,nose,navy,S.paint)
  b.quad(low,[-low[0],low[1],low[2]],[-nose[0],nose[1],nose[2]],nose,navy,S.paint)
  b.tri([s*.214,4.56,9.15],[s*.121,9.92,14.76],[s*.214,4.56,12.88],aqua,S.paint)
  b.tri([s*.221,4.58,11.06],[s*.205,8.8,14.68],[s*.218,4.58,12.447],yellow,S.strip)
  b.oval(s*.174,8.318,14.924,.039,.676,.607,white,S.paint,12,6)
  b.box(s*.068,10.23,15.746,.147,.096,2.328,white)
  for(const z of [-10.564,8.08]){
   b.box(s*1.875,3.516,z,.155,1.82,1.052,metal)
   b.box(s*1.887,3.516,z,.174,1.767,.969,white,S.paint)
   b.box(s*1.988,3.366,z,.058,.063,.348,ink)
   b.oval(s*1.981,3.933,z,.056,.165,.135,ink,S.window,8,4)
   b.box(s*1.979,3.216,z,.024,.127,.094,red)
  }
  for(let j=0;j<26;j++){
   const z=-9.41+.65*j
   b.oval(1.872*s,3.991,z,.062,.271,.177,metal,0,8,5)
   b.oval(1.912*s,3.991,z,.047,.219,.141,j%5?navy:0xffdb98,j%5?S.window:S.lamp,8,5)
  }
  b.panel(s*1.965,3.119,-6.52,5.98,.916,s*pi/2,0xffffff,S.print,markUV(57))
  b.panel(s*1.943,3.342,5.55,2.52,.43,s*pi/2,navy,S.print,markUV(63))
  b.oval(s*1.166,2.24,-13.59,.123,.103,.128,white,S.front)
 }
}

function aerofoil(b:Batch,side:number,span:number,tip:number,start:number,end:number,dz:number,y:number,up:number,wing:boolean){
 const s=side
 const a:V=[s*.49,y,start],k:V=[s*.49,y,end],m:V=[s*span,y+up,dz],n:V=[s*span,y+up,dz+tip]
 const c:V=[s*.49,y-(wing?.48:.222),start],e:V=[s*.49,y-.18,end]
 const q:V=[s*span,y+up-.116,dz],r:V=[s*span,y+up-.085,dz+tip]
 b.quad(a,m,n,k,0xc1c7cf,S.paint)
 b.quad(c,e,r,q,white,S.paint)
 b.quad(a,c,q,m,metal,S.chrome)
 b.quad(k,n,r,e,trim,S.paint)
 if(!wing)return
 for(const f of [.28,.5,.72,.938]){
  const edge=between(k,n,f),nose=between(a,m,f)
  b.beam(nose,between(nose,edge,.84),.042,metal)
  b.tube([edge[0],edge[1]-.246,edge[2]-1.71],[edge[0],edge[1]-.102,edge[2]+.36],.182,metal,S.paint,8,.041)
 }
 b.beam(between(a,k,.67),between(m,n,.65),.055,metal)
 const t:V=[s*(span+.814),y+up+1.61,dz+.763]
 b.quad(m,n,[t[0],t[1],t[2]+.76],t,aqua,S.paint)
 b.beam(m,t,.077,white,S.strip)
 b.oval(t[0],t[1],t[2],.161,.13,.196,s<0?red:0x3bffaf,S.neon)
}
function nacelle(b:Batch,s:number){
 const x=s*5.18,y=1.739
 b.beam([x,1.89,-2.5],[x,2.32,.31],.253,trim,0,.513)
 b.tube([x,y,-3.31],[x,y,-.57],1.013,navy,S.paint,20,.931)
 b.tube([x,y,-.563],[x,y,.617],.888,metal,S.chrome,20,.614)
 b.tube([x,y,-3.56],[x,y,-3.302],.974,trim,S.chrome,20,1.021)
 b.tube([x,y,-3.576],[x,y,-3.552],.862,ink,S.rubber,20)
 b.tube([x,y,.593],[x,y,.976],.562,ink,S.rubber,18,.51)
 b.tube([x,y,.851],[x,y,1.47],.338,metal,S.chrome,12,.081)
 b.tube([x,y,-3.587],[x,y,-3.85],.194,trim,S.chrome,14,.061)
 for(let i=0;i<14;i++){
  const a=i*TAU/14
  b.beam([x+sin(a)*.24,y+cos(a)*.24,-3.591],[x+sin(a+.18)*.809,y+cos(a+.18)*.809,-3.591],.041,0x47515e)
 }
 b.tube([x,y,-2.96],[x,y,-2.84],1.018,aqua,S.paint,20)
 b.tube([x,y,-2.81],[x,y,-2.73],1.017,yellow,S.paint,20)
}
function gear(){
 const b=new Batch()
 for(const s of [0,-1,1]){
  const x=s*2.55,z=s?2.29:-11.56,r=s?.464:.349
  b.cyl(x,1.26,z,.117,1.743,trim,S.chrome)
  b.tube([x,.59,z],[x*.73,1.94,z-1.166],.068,metal,S.chrome)
  b.box(x-.257,1.33,z,.095,.722,.662,white)
  for(const k of [-1,1]){
   b.tube([x+.096*k,r,z],[x+.367*k,r,z],r,0x161823,S.rubber,14)
   b.tube([x+.373*k,r,z],[x+.391*k,r,z],r*.55,trim,S.chrome,12)
  }
 }
 return b
}
export function passengerJet(){
 const b=new Batch();body(b)
 for(const s of [-1,1]){
  aerofoil(b,s,14.7,1.64,-2.63,4.97,4.39,2.594,1.244,true)
  aerofoil(b,s,6.1,1.17,10.26,14.05,13.38,4.42,.465,false)
  nacelle(b,s)
 }
 return b
}
export class FlightTraffic{
 private jet:T.Mesh
 private wheels:T.Mesh
 private shadow:T.Mesh
 constructor(private d:Display){
  const body=passengerJet().mesh(d.mat),landing=gear().mesh(d.mat)
  body.add(landing)
  const parked=body.clone()
  parked.rotation.y=pi;parked.position.set(jetStand.x,.176,jetStand.z)
  this.jet=body;this.wheels=landing
  d.scene.add(parked,body)
  this.shadow=new T.Mesh(new T.PlaneGeometry(28,34),new T.ShaderMaterial({
   uniforms:{strength:{value:0}},
   vertexShader:'varying vec2 t;void main(){t=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
   fragmentShader:'varying vec2 t;uniform float strength;void main(){vec2 q=abs(t-.5)*2.;float d=min(length(q*vec2(1.,3.)),length(q*vec2(4.,1.)));gl_FragColor=vec4(.015,.021,.04,(1.-smoothstep(.05,1.,d))*strength);}',
   transparent:true,depthWrite:false
  }))
  this.shadow.rotation.x=-pi/2;this.shadow.layers.set(SMALL);d.scene.add(this.shadow)
 }
 update(t:number){
  const a=airlinerAt(t)
  this.jet.visible=a.visibility
  this.jet.position.set(a.x,a.y,a.z);this.jet.rotation.set(a.pitch,-a.yaw,a.bank,'YXZ')
  this.wheels.visible=a.gear>.05
  this.wheels.position.y=1.99*(1-a.gear);this.wheels.scale.y=a.gear
  this.shadow.visible=a.y<26
  if(this.shadow.visible){
   this.shadow.position.set(a.x,.317,a.z);
   (this.shadow.material as T.ShaderMaterial).uniforms.strength.value=.74*(1-smooth(1,26,a.y))
  }
 }
}
