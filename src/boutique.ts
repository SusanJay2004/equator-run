import * as T from 'three'
import {Batch,S,V} from './geometry'
import {Display,SMALL,DETAIL,PLAYER,SKY,GROUND,FINE} from './render'
import {shop,mirrorZ,mirrorX,nearBoutique,runway} from './atelier'
import {wordmarkUV} from './wayfinding'
import {abs,cos,dist2,sin,smooth,TAU} from './math'
import {Scenery} from './roads'
import type {Driver} from './vehicles'
import {collection} from './wardrobe'

const green=0x125451,dark=0x0a282d,latte=0xe3c795,bronze=0x9f643c,brass=0xc99751,lamp=0xffebb2,hot=0xffbe66,cream=0xfff5cf,wood=0x80432a,cherry=0x87303c
const sides=[-1,1],pi=Math.PI
const print=(b:Batch,n:number,x:number,y:number,z:number,w:number,h:number,yaw=0)=>b.panel(x,y,z,w,h,yaw,cream,S.lit,wordmarkUV(n))
const base=.172
function house(){
 const b=new Batch()
 b.box(0,6.31,0,16.663,1.614,15.54,dark,S.enamel)
 b.box(0,7.197,0,16.877,.186,15.92,brass,S.railSteel)
 b.box(0,5.655,-7.825,16.894,.193,.691,brass,S.railSteel)
 b.box(0,5.79,-8.021,16.751,.056,.112,hot,S.strip)
 b.box(0,6.422,-7.822,5.926,1.38,.146,dark,S.enamel)
 print(b,88,0,6.435,-7.915,5.313,1.255)
 b.box(0,3.236,7.574,16.101,6.422,.393,green,S.enamel)
 b.box(0,5.397,.443,16.202,.113,14.994,latte,S.sandstone)
 b.box(0,5.163,-7.393,16.23,.759,.36,dark,S.enamel)
 b.box(0,4.849,-7.422,16.292,.136,.45,brass,S.railSteel)
 b.box(0,4.832,-7.286,15.901,.056,.501,lamp,S.lamp)
 b.tile(0,base,0,16.447,15.676,0xbaa694,S.terrazzo)
 b.tile(0,base+.005,1.558,6.327,10.431,0xc0a983,S.teak)
 b.ring([0,base+.02,1.867],1.829,.024,brass,S.railSteel,48)
 b.ring([0,base+.02,1.867],1.711,.017,brass,S.railSteel,48)
 b.tile(0,base+.004,-6.831,3.339,1.773,dark,S.cloth)
 for(const s of sides){
  b.box(s*8.132,2.929,0,.468,5.752,15.374,green,S.enamel)
  b.box(s*7.955,2.344,0,.331,4.269,15.112,0xad7451,S.teak)
  b.box(s*7.782,3.884,0,.171,.044,14.763,lamp,S.strip)
  for(const x of [8.084,1.741]){
   b.box(s*x,2.419,-7.382,.323,4.82,.511,brass,S.railSteel)
   b.box(s*x,2.419,-7.679,.176,4.82,.178,green,S.enamel)
   b.box(s*x,2.419,-7.789,.023,4.82,.045,hot,S.strip)
  }
  b.box(s*5.018,.317,-6.054,5.881,.445,2.491,green,S.enamel)
  b.box(s*5.018,.554,-6.054,5.897,.052,2.547,brass,S.railSteel)
  for(const u of [-1,1])b.box((5.274+u*.716)*s,.216,-7.342,3.78,.146,.31,green)
  b.box(s*4.968,.389,-7.331,5.948,.151,.229,brass,S.enamel)
  print(b,89,4.986*s,1.025,-7.38,1.625,.394)
  for(let j=0;j<3;j++)b.box((3.769+j*1.286)*s,.627,-5.709,.911,.115,.941,0xefe4c9,S.sandstone)
  for(let j=0;j<2;j++){
   const x=(3.688+j*2.403)*s
   b.cyl(x,.753,-5.971,.684,.388,latte,S.sandstone,22)
   b.cyl(x,.741,-5.971,.691,.032,hot,S.strip,22)
   b.cyl(x,.946,-5.971,.722,.037,wood,S.teak,24)
  }
  for(let i=0;i<22;i++){
   const x=(2.932+i*.246)*s
   b.box(x,6.416,-7.776,.109,1.073,.121,bronze,S.enamel)
   b.box(x,6.416,-7.862,.031,.923,.057,brass,S.chrome)
  }
  b.box(8.289*s,6.562,.07,.195,1.088,15.542,dark,S.enamel)
  for(const z of [-5.94,0,5.83])print(b,89,s*8.403,6.51,z,3,.761,s*pi/2)
  b.box(6.194*s,4.472,-7.393,.052,.572,.061,brass,S.railSteel)
  b.box(5.075*s,4.296,-7.384,5.95,.038,.048,brass,S.railSteel)
  for(const z of [-4.421,1.79,6.031]){
   b.box(3.926*s,5.133,z,6.995,.121,.147,wood,S.teak)
   b.box(3.926*s,5.067,z,6.671,.044,.075,cream,S.strip)
  }
 }
 print(b,91,0,5.18,-7.609,2.859,.632)
 return b
}
function loft(){
 const b=new Batch()
 for(const s of sides){
  for(const z of [-5.467,.357,4.893]){
   const x=s*3.545
   b.cyl(x,4.756,z,.036,1.114,bronze,S.railSteel,8)
   b.cyl(x,4.235,z,.446,.411,green,S.enamel,18,.074)
   b.cyl(x,4.026,z,.453,.04,brass,S.railSteel,18)
   b.cyl(x,4.013,z,.371,.037,lamp,S.lamp,18)
   for(let i=0;i<9;i++){
    const a=i*TAU/9
    b.beam([x+.101*cos(a),4.441,z+.101*sin(a)],[x+.451*cos(a),4.025,z+.451*sin(a)],.013,brass,S.chrome)
   }
  }
  for(let i=0;i<7;i++){
   const x=(.342+i*1.067)*s
   b.box(x,5.281,-.093,.153,.218,14.1,0x9c6849,S.teak)
  }
  for(const x of [3.74,6.114]){
   b.cyl(x*s,4.753,-5.936,.143,.858,bronze,S.enamel,10)
   b.cyl(x*s,4.308,-5.936,.132,.048,lamp,S.lamp,12)
   b.ring([x*s,2.329,-5.241],1.32,.033,hot,S.strip,32,true,0,TAU,1.244)
  }
  for(let i=0;i<5;i++){
   const z=-2.946+i*1.372
   b.box(s*7.442,1.833,z,.57,3.2,.051,brass,S.enamel)
  }
  for(let j=0;j<5;j++){
   const y=.273+j*.667
   b.box(s*7.396,y,-.101,.816,.084,6.143,wood,S.teak)
   b.box(s*7.023,y,-.101,.087,.063,6.134,brass,S.railSteel)
   b.box(s*7.126,y-.061,-.101,.081,.024,6.039,cream,S.strip)
   for(let k=0;k<12;k++){
    const z=-2.864+k*.491,id=(k+j*3+(s===-1?2:0))%8
    const cloth=collection[id].swatch
    if(j===3||j===1){
     b.box(s*7.277,y+.208,z,.312,.365,.294,cloth[4],S.cloth)
     b.box(s*7.277,y+.331,z,.327,.042,.302,cloth[2],S.enamel)
     b.ring([s*7.272,y+.42,z],.116,.013,latte,S.railSteel,12,true,0,pi,.87)
     b.box(s*7.117,y+.277,z,.037,.096,.131,brass,S.chrome)
    }else{
     for(let i=0;i<3+id%2;i++)b.box(s*7.321,y+.091+i*.096,z,.493,.087,.446,cloth[i],S.cloth)
     b.box(s*7.061,y+.101,z,.006,.046,.149,cream,S.enamel)
    }
   }
  }
 }
 return b
}
function rack(b:Batch,x:number,z:number,k:number){
 const y=1.738
 b.box(x,.252,z,1.367,.16,3.652,0x644438,S.teak)
 b.box(x,.33,z,1.244,.042,3.508,latte,S.sandstone)
 b.tube([x,y,z-1.671],[x,y,z+1.671],.035,brass,S.chrome,8)
 for(const s of sides){
  b.cyl(x,1.028,z+s*1.663,.045,1.409,brass,S.chrome,8)
  b.cyl(x,.359,z+s*1.663,.139,.074,brass,S.railSteel,10)
 }
 for(let i=0;i<13;i++){
  const shift=-1.412+i*.231,cloth=collection[(i+2*k)%8].swatch
  const hem=.247+sin(i*8.21)*.064
  b.place(x,y,z+shift,.224*sin(i*9.371),()=>{
   b.ring([0,.008,.008],.066,.012,brass,S.chrome,10,true,-.28,pi*1.41)
   const dye=cloth[0]
   b.box(0,-.568+hem*.5,0,.419,.735-hem,.106,dye,S.cloth)
   b.box(0,-.181,0,.136,.083,.114,cloth[2],S.cloth)
   b.box(-.006,-.513+hem*.5,-.059,.011,.576-hem,.012,cloth[1],S.cloth)
   for(const s of sides){
    b.beam([0,-.078,0],[s*.272,-.194,0],.024,bronze,S.teak)
    b.beam([s*.196,-.207,0],[s*.278,-.816+hem*1.7,.019],.126,cloth[i%3?0:1],S.cloth,.129)
    b.beam([0,-.182,0],[s*.247,-.276,0],.118,dye,S.cloth,.142)
    b.box(s*.278,-.795+hem*1.7,.014,.134,.069,.136,cloth[2],S.cloth)
   }
  })
 }
}
function orchid(b:Batch,x:number,y:number,z:number,s:number){
 b.cyl(x,y+.123*s,z,s*.121,.25*s,green,S.enamel,12,s*.178)
 b.cyl(x,y+.245*s,z,s*.181,.035*s,brass,S.railSteel,12)
 for(let i=0;i<11;i++){
  const a=i*2.397,r=.134+.052*sin(i*6.2)
  const pt=(f:number,g:number,w=0):V=>[x+(cos(a)*f+sin(a)*w)*s,y+g*s,z+(sin(a)*f-cos(a)*w)*s]
  b.quad(pt(0,.23),pt(r,.44,.051),pt(r*1.63,.318),pt(r,.445,-.052),i%2?0x446a32:0x256b49,S.foliage)
  if(i%4)continue
  b.beam(pt(.014,.256),pt(r,.677),.011*s,0x438340)
  b.beam(pt(r,.677),pt(r*2,.816),.009*s,0x3a622a)
  for(let j=0;j<5;j++){
   const [u,v,w]=pt(r*(1+.241*j),.66+j*.036,(j%2?.046:-.043))
   b.oval(u,v,w,s*.041,s*.035,s*.036,i%8?0xdc4079:0xffebd1,S.cloth,6,4)
   b.oval(u,v,w-.031*s,s*.014,s*.012,s*.016,hot,S.strip,6,3)
  }
 }
}
function fixtures(){
 const b=new Batch()
 rack(b,-4.638,-.771,0);rack(b,4.638,-.771,1)
 for(let i=0;i<21;i++){
  const x=-7.65+i*.199
  b.cyl(x,1.89,4.782,.134,3.397,i%2?cherry:0x982642,S.cloth,10)
 }
 b.box(-5.632,3.648,4.788,4.237,.134,.276,brass,S.railSteel)
 print(b,90,-5.652,4.101,4.824,2.618,.672)
 b.box(-5.63,4.097,4.893,3.046,.831,.084,dark,S.enamel)
 b.box(4.763,.687,3.989,3.426,1.052,1.103,green,S.enamel)
 b.box(4.763,1.232,3.989,3.511,.071,1.242,latte,S.terrazzo)
 b.box(4.763,.246,3.989,3.451,.135,1.126,bronze,S.railSteel)
 for(let k=0;k<23;k++)b.box(3.114+.147*k,.76,3.413,.019,.899,.044,bronze,S.railSteel)
 b.box(4.817,.829,3.329,1.951,.536,.166,dark,S.enamel)
 print(b,89,4.817,.831,3.237,1.677,.406)
 b.box(4.428,1.296,4.169,.431,.082,.327,brass,S.enamel)
 b.box(4.428,1.418,4.169,.035,.242,.057,brass,S.railSteel)
 b.box(4.428,1.579,4.169,.516,.307,.065,dark,S.enamel)
 b.box(4.428,1.576,4.204,.496,.283,.023,0x70b6c2,S.strip)
 orchid(b,5.978,1.276,3.869,1.11)
 for(const s of sides)orchid(b,s*7.133,.594,-6.817,1.997)
 print(b,88,5.777,2.951,7.289,3.286,.811)
 b.box(1.32,2.062,7.023,4.823,3.794,.483,brass,S.railSteel)
 for(const s of sides){
  b.box(1.32+s*2.279,2.126,6.742,.084,3.584,.079,lamp,S.lamp)
  b.box(1.32+s*2.159,2.126,6.753,.036,3.561,.081,wood,S.teak)
  b.box(1.32,2.126+s*1.795,6.719,4.641,.056,.041,hot,S.strip)
 }
 print(b,89,1.32,4.452,7.071,3.276,.819)
 for(const x of [-2.5,6.789]){
  for(let i=0;i<8;i++)b.box(x+.092*i,2.494,7.212,.043,4.474,.157,brass,S.railSteel)
 }
 return b
}
function glazing(d:Display){
 const material=new T.ShaderMaterial({
  vertexShader:'varying vec3 pt;void main(){vec4 v=modelMatrix*vec4(position,1.);pt=v.xyz;gl_Position=projectionMatrix*viewMatrix*v;}',
  fragmentShader:'varying vec3 pt;void main(){vec3 v=normalize(cameraPosition-pt);float t=1.-abs(v.z);float stripe=smoothstep(.9,1.,sin((pt.x-pt.y*.51)*1.88));gl_FragColor=vec4(.61,.854,.956,.034+.14*t*t+.047*stripe);}',
  side:T.DoubleSide,depthWrite:false,transparent:true
 })
 const group=new T.Group()
 for(const s of sides){
  const o=new T.Mesh(new T.PlaneGeometry(5.884,4.41),material)
  o.position.set(s*4.915,2.656,-7.313)
  group.add(o)
 }
 const doors=sides.map(s=>{
  const b=new Batch()
  for(const j of sides)b.box(.824*j,2.362,0,.033,4.412,.048,brass,S.railSteel)
  b.box(0,.269,0,1.678,.184,.106,dark,S.enamel)
  b.box(0,4.465,0,1.679,.321,.106,brass,S.enamel)
  b.box(0,1.166,0,1.689,.053,.075,brass,S.railSteel)
  const f=b.mesh(d.mat)
  const door=new T.Mesh(new T.PlaneGeometry(1.636,4.423),material)
  door.position.y=2.4;f.add(door);group.add(f);return f
 })
 return {group,doors}
}
export class Shopfront{
 private shell:T.Mesh
 private floor:T.Mesh
 private stock:T.Mesh
 private glass:ReturnType<typeof glazing>
 private mirror:T.Mesh<T.PlaneGeometry,T.ShaderMaterial>
 private view=new T.PerspectiveCamera()
 private reflection?:T.WebGLRenderTarget
 private last=-100
 private d:Display
 constructor(sc:Scenery){
  const d=this.d=sc.display
  this.shell=house().mesh(d.mat,true)
  this.floor=loft().mesh(d.mat,true)
  this.stock=fixtures().mesh(d.mat,true)
  this.glass=glazing(d)
  for(const o of [this.shell,this.floor,this.stock,this.glass.group]){
   o.position.set(shop.x,0,shop.z)
   o.traverse(v=>v.layers.set(o===this.shell?0:SMALL));d.scene.add(o)
  }
  const shader=new T.ShaderMaterial({
   uniforms:{image:{value:null}},
   vertexShader:'varying vec2 v; void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
   fragmentShader:'varying vec2 v;uniform sampler2D image;void main(){float rim=smoothstep(.94,1.,length(v*2.-1.)*.707);gl_FragColor=vec4(texture2D(image,v).rgb*vec3(.94,.956,.946)+.025+rim*.085,1.);}',
   side:T.DoubleSide
  })
  this.mirror=new T.Mesh(new T.PlaneGeometry(4.282,3.451),shader)
  this.mirror.position.set(mirrorX,2.126,mirrorZ)
  this.mirror.layers.set(SMALL)
  d.scene.add(this.mirror)
  sc.shade(shop,18,18,.37)
  for(const s of sides){
   sc.glow({x:shop.x+s*4.926,z:shop.z-6.187},6.3,lamp,.748)
   sc.glow({x:shop.x+s*4.7,z:shop.z+1.443},7.51,lamp,.62)
  }
  sc.glow(runway,8.55,0xffefcd,.7)
  sc.glow({x:shop.x,z:shop.z-9.336},5.66,0xffd89e,.438)
 }
 update(p:Driver,t:number,photo:boolean){
  const d=this.d,lens=d.camera,eye=lens.position,d2=dist2(eye,shop)
  this.shell.visible=d2<361**2
  this.stock.visible=this.floor.visible=d2<54**2
  this.glass.group.visible=d2<88**2
  if(this.glass.group.visible){
   const open=p.mode==='foot'?1-smooth(2.434,4.817,Math.hypot(p.x-shop.x,p.z-shop.z+7.397)):0
   this.glass.doors.forEach((o,i)=>o.position.set((i?1:-1)*(.847+1.623*open),0,-7.227))
  }
  const near=mirrorZ-eye.z
  this.mirror.visible=false
  if(d2>20**2||eye.y>5.5||near<.083||abs(eye.x-shop.x)>8.21)return
  const key=nearBoutique(p)||photo,age=t-this.last
  const gap=key?(d.quality===2?0:.042):.198
  if(this.reflection&&age>0&&age<gap&&!photo){this.mirror.visible=true;return}
  this.last=t
  const cam=this.view,r=d.renderer,target=r.getRenderTarget()
  // The surface itself defines the oblique viewing window. Its near plane
  // clips the back wall. No stencil pass or mirrored character clone.
  const x=mirrorX-eye.x,y=2.126-eye.y
  cam.position.set(eye.x,eye.y,mirrorZ+near)
  cam.near=near+.036;cam.far=near+89
  cam.projectionMatrix.makePerspective(x-2.141,x+2.141,y+1.7255,y-1.7255,cam.near,cam.far)
  cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert()
  cam.layers.set(0)
  for(const layer of [PLAYER,SMALL,DETAIL,GROUND,SKY,FINE])cam.layers.enable(layer)
  cam.updateMatrixWorld()
  const a=this.reflection??=new T.WebGLRenderTarget(640,516,{depthBuffer:true})
  const u=d.uniforms.uMirrorOn,previous=u.value
  u.value=0;r.setRenderTarget(a);r.render(d.scene,cam);r.setRenderTarget(target);u.value=previous
  this.mirror.material.uniforms.image.value=a.texture;this.mirror.visible=true
 }
}
