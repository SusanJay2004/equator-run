import * as T from 'three'
import {Atlas,Area,Bounds} from './atlas'
import {mapBox,canvas,coverMap} from './mapInk'
import {L,Optics,value} from './optics'
import {sunlightFunctions} from './helios'
import {SeaState} from './seaState'
import {Banks} from './banks'
import {seaSurface,shoreSide} from './coastline'
import {Lawn} from './lawn'
import {P} from '../math'

const groundVertex=`
varying vec3 wp,nw;
void main(){
 vec4 w=modelMatrix*vec4(position,1.);
 wp=w.xyz;
 nw=normal;
 gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*(w.xyz-cameraPosition),1.);
}`
const groundFrag=sunlightFunctions+`
uniform sampler2D islandColour,blockColour,granite,tileNormal,concrete,rockMap;
uniform sampler2D grass,turf,sand,shore;
uniform vec4 islandBox,blockBox;
varying vec3 wp,nw;
void main(){
 vec2 p=wp.xz;
 vec2 st=(p-blockBox.xy)*blockBox.zw;
 vec4 atlas=texture2D(islandColour,(p-islandBox.xy)*islandBox.zw);
 vec3 mask=atlas.rgb;
 float band=max(abs(st.x-.5),abs(st.y-.5));
 vec4 cover=texture2D(blockColour,st);
 if(band<.477&&cover.a<.5)discard;
 vec3 m=cover.rgb;
 mask=mix(m,mask,smoothstep(.449,.497,band));
 if(mask.r<.45)discard;
 // Kept above water on piers, but below the waterfront steps on its east side.
 if(p.y> -99.801&&p.y< -68.11&&p.x>282.25+.174*(p.y+84.)&&p.x<299.)discard;
 vec3 v=cameraPosition-wp;
 float dist=length(v);v/=dist;
 float high=smoothstep(22.,141.,cameraPosition.y-wp.y);
 float away=smoothstep(164.,492.,dist);
 float grow=away*.92+.08*high;
 // At the last antialiased land pixel the green material code is
 // premultiplied by the amount of land. Decode before classifying it.
 float kind=mask.g/max(.472,mask.r);
 float code=mix(kind,max(kind,atlas.g*(1.-atlas.b)),grow);
 if(band<.42&&code>.46&&wp.y<.56){
  vec2 nearSand=textureLod(blockColour,st,3.41).rg;
  if(nearSand.r<.82&&nearSand.g>nearSand.r*.731)code=max(code,.982);
 }
 float foliage=smoothstep(.22,.54,code)*(1.-smoothstep(.83,.92,code));
 float beach=smoothstep(.842,.964,code);
 vec3 n=normalize(nw);
 mat2 stoneFrame=mat2(.842,-.539,.539,.842);
 vec2 uv=stoneFrame*p*(.877/3.);
 vec4 stone=texture2D(granite,uv);
 vec3 concreteMap=texture2D(concrete,uv*.581).rgb;
 float dirt=fb(p*.038)+fb(p*.3)*.31;
 vec3 grey=mix(vec3(.44,.455,.466),concreteMap,.57);
 vec3 colour=mix(grey,stone.rgb,.72);
 float spread=clamp(smoothstep(370.,830.,dist),0.,1.);
 float stain=fb(p*.077)+fb(p*.47)*.29;
 // Sawn granite on dry land. At a grazing angle an uninterrupted
 // specular sheet can make the entire plaza read as part of the bay.
 // Give each piece its own variance and let the joints drain first.
 vec2 grid=uv*vec2(3.,6.);
 vec2 aa=clamp(fwidth(grid),.001,.23);
 grid.x+=mod(floor(grid.y),2.)*.5;
 vec2 edge=.5-abs(fract(grid)-.5);
 vec2 cuts=smoothstep(vec2(.005,.008)-aa,vec2(.005,.008)+aa,edge);
 float seams=(1.-min(cuts.x,cuts.y))*(1.-smoothstep(11.,53.,dist));
 float tilt=hash21(floor(grid))-.5;
 float slab=1.-smoothstep(.196,.36,code);
 float sharp=1.-smoothstep(14.,43.,dist);
 float tile=tilt*sharp;
 float basin=stain*.68+.22*dirt-.146*tile-.38*seams;
 float damp=smoothstep(1.212,1.487,wet*.884+basin);
 float water=wet*(.072+.761*damp);
 colour*=mix(1.,.981+.208*tile-.273*seams,slab);
 colour+=vec3(.043,.022,-.006)*tile*slab;
 vec3 norm=texture2D(tileNormal,uv).rgb*2.-1.;
 norm.xy=norm.xy*stoneFrame+vec2(tile,-tile)*.061*slab;
 if(code>.22){
  vec2 blades=p*.267+vec2(.19,-.12)*dirt;
  vec3 field=texture2D(grass,blades).rgb;
  vec3 organic=texture2D(grass,vec2(p.x-p.y,p.x+p.y)*.073).rgb;
  vec3 lush=mix(field,organic,.212)*vec3(.804,1.083,.76);
  lush*=.88+.24*dirt-.295*smoothstep(.64,.76,code);
  colour=mix(colour,lush,foliage);
  norm=mix(norm,texture2D(turf,blades).rgb*2.-1.,foliage);
  vec2 shell=p*.204+vec2(.056,-.021)*stain;
  vec3 grains=mix(texture2D(sand,shell).rgb,texture2D(sand,vec2(p.x+p.y,p.y-p.x)*.081+vec2(.278,.856)).rgb,.41);
  grains*=.904+.151*dirt;
  colour=mix(colour,mix(grains,vec3(.938,.81,.644),.229)*vec3(1.316,1.331,1.231),beach);
  norm=mix(norm,texture2D(shore,shell).rgb*2.-1.,beach);
  water*=max(.0,1.-foliage-beach);
 }
 // Aggregate building shadows, open spaces and forest tone survive
 // beyond the high resolution geometry streamed into the neighbourhood.
 float orthophoto=sat(.058+away*.864+high*.206);
 float lightField=mix(.313,1.517,atlas.a);
 vec3 distant=mix(vec3(.904,.937,.993),vec3(.826,.973,1.056),foliage);
 colour*=mix(vec3(1.),distant*(.279+.803*lightField),orthophoto);
 float verge=atlas.b*smoothstep(.10,.467,atlas.b);
 float bed=max(mask.b,verge*away*.758);
 colour=mix(colour,vec3(.117,.132,.151),bed);
 n=normalize(n+vec3(norm.x,0.,norm.y)*(.61+.34*foliage-.476*water)*(1.-spread));
 vec3 base=colour*colour*(.49+.129*dirt+.11*beach)*(1.-wet*(.29-.138*beach));
 float shade=shadeAt(wp,n);
 vec3 lights=hemi(n)+sunlight*max(.0,dot(n,keyDir))*shade;
 vec3 lit=base*(lights+headlights(wp,n)+lamp(wp,n,v,.511,.84));
 float fres=power5(1.-abs(dot(n,v)));
 vec3 refl=reflectSky(reflect(-v,n),.34);
 if(water>.01&&dist<230.){
  float fade=1.-smoothstep(23.,112.,dist);
  refl=reflection(wp,n.xz*mix(.009,.045,fade),.674-.4*damp,refl);
  lit+=refl*(.052+.352*fres)*water*(.328+.672*fade);
 }
 lit+=spec(n,v,mix(.63,.146,water),vec3(.035))*sunlight*shade*(1.-foliage)*.76;
 gl_FragColor=vec4(fog(lit,-v,dist,wp.y),1.);
}`
const seaFrag=sunlightFunctions+`
varying vec3 wp,ns,crest;
uniform sampler2D rockMap,blockColour;
uniform vec4 blockBox;
float swell(vec2 s){
 vec2 t=vec2(clockTime*.057,-clockTime*.017);
 float d=fb(s*.27+t*1.46);
 return fb(vec2(s.x*.719,s.y*2.32)+d*.578+t)+.47*fb(s*vec2(2.3,5.)+t*3.21-d*.52);
}
void main(){
 vec3 v=cameraPosition-wp;float dist=length(v);v/=dist;
 vec2 st=(wp.xz-blockBox.xy)*blockBox.zw;
 vec4 cover=texture2D(blockColour,st);
 if(max(abs(st.x-.5),abs(st.y-.5))<.47&&cover.a<.5)discard;
 vec2 p=wp.xz+vec2(.339,-.191)*clockTime;
 float k=.051+.00072*min(68.,dist);
 float a=swell(p),b=swell(p+vec2(k,0.)),c=swell(p+vec2(0.,k));
 float far=smoothstep(148.,903.,dist);
 vec3 n=normalize(ns+vec3((a-b)*.285,0.,(a-c)*.27));
 n.xz*=1.+rain*.614;
 n.xz*=1.-far*.81;
 vec3 rv=reflect(-v,n);
 float f=power5(1.-sat(dot(n,v)));
 vec3 surface=mix(vec3(.002,.012,.023),vec3(.005,.061,.065),day);
 surface=mix(surface,surface.bgr,gold*.185);
 // Average the solar occlusion over a wider footprint on the water.
 // Tall CBD towers reach far out across the bay at golden hour.
 vec2 scatter=vec2(a-.72,b+c-1.41);
 float flight=smoothstep(7.,101.,cameraPosition.y-wp.y);
 vec3 surfacePoint=wp+vec3(scatter.x,.0,scatter.y)*(.269+2.279*flight);
 vec3 up=vec3(0.,1.,0.);
 float shade=shadeAt(surfacePoint,up);
 if(flight>.061&&shadows.y>.5){
  float blur=1.96*flight;
  float halo=shadeAt(surfacePoint+vec3(.847,0.,.486)*blur,up)
   +shadeAt(surfacePoint+vec3(-.882,0.,.493)*blur,up)
   +shadeAt(surfacePoint-vec3(.057,0.,.921)*blur,up);
  shade=mix(shade,halo*.333,.691*flight);
 }
 float hazeWash=fb(wp.xz*.046-vec2(.171,-.106)*clockTime);

 vec3 sky=highSky(rv,2.)*.737;
 vec3 ref=reflection(wp,vec2(n.x*.24,n.z*.619),.26+far*.292,sky);
 ref=mix(ref,sky,smoothstep(1250.,2340.,dist));
 vec2 uv=(wp.xz-blockBox.xy)*blockBox.zw;
 float apron=1.-smoothstep(.441,.489,max(abs(uv.x-.5),abs(uv.y-.5)));
 vec2 sandbed=textureLod(blockColour,uv,5.7).rg;
 float island=smoothstep(.44,.896,sandbed.g/max(.06,sandbed.r))*apron;
 float coastal=clamp(sandbed.y*2.18,0.,1.)*island;
 vec3 col=surface*(.643+shade*.357)+ref*(.169+.665*f);
 col+=flight*vec3(.011,.029,.032)*(.31+.785*hazeWash)*day;
 col*=1.+.066*(hazeWash-.5)+.067*(a-.77);
 col=mix(col,vec3(.019,.393,.374)*(.32+.572*shade)*day+ref*(.12+.45*f),coastal*.849);
 float breaker=smoothstep(.481,.764,.5+.5*sin(clockTime*1.61+14.7*sandbed.y+.947*a));
 col+=vec3(.55,.732,.768)*(.28+.67*day)*island*(.14+breaker*.73)*smoothstep(.205,.478,sandbed.r+.064*a)*(.66+.5*fb(p*4.733));
 col+=spec(n,v,.176,vec3(.11))*sunlight*shade*.93;
 // Broad wave facets refract the colour below the crest. Turbulence
 // of the twin wake ridges crests white even in the lee of a bridge.
 if(crest.z+crest.x>.001){
  float wake=smoothstep(.025,.794,crest.r*(.85+fb(wp.xz*6.4+a)));
  float sunSide=pow(sat(dot(keyDir,-v)),3.);
  col+=vec3(.007,.165,.141)*crest.g*day*(.68+sunSide*1.32);
  col+=vec3(.013,.056,.089)*crest.z;
  float head=smoothstep(.23,.48,crest.z)*smoothstep(.29,.631,crest.g)*smoothstep(.57,.98,a);
  col=mix(col,vec3(.71,.94,.978)*(.144+day*(.417+.45*shade))+.28*ref,sat(wake*.92+head*.86));
 }
 col+=vec3(.7,.934,1.)*rain*smoothstep(.831,1.,fb(p*13.))*sat(1.-dist*.025);
 gl_FragColor=vec4(fog(col,-v,dist,0.),1.);
}`
function setCover(a:Atlas,w:number,h:number,box:Bounds,local:boolean){
 const c=canvas(w,h)
 coverMap(c,a,box,local)
 let tex:T.Texture
 if(!local&&a.vegetation){
  const bytes=new Uint8Array(c.getImageData(0,0,w,h).data.buffer)
  a.vegetation.apply(bytes)
  tex=new T.DataTexture(bytes,w,h,T.RGBAFormat)
  c.canvas.width=c.canvas.height=1
 }else tex=new T.CanvasTexture(c.canvas)
 tex.flipY=false;tex.generateMipmaps=true;tex.minFilter=T.LinearMipmapLinearFilter
 tex.magFilter=T.LinearFilter;tex.needsUpdate=true
 const size=new T.Vector4(box.left,box.top,1/(box.right-box.left),1/(box.bottom-box.top))
 return {tex,size,c}
}
export const seaLevel=seaSurface
const tile=shoreSide
export class Terrain{
 private lawn:Lawn
 private ground:T.ShaderMaterial
 private far:ReturnType<typeof setCover>
 private centre:ReturnType<typeof setCover>
 private maskX=0;private maskZ=0
 private tx=Infinity;private tz=Infinity
 private active=new Map<number,T.Mesh>()
 readonly ocean:SeaState
 private banks:Banks
 constructor(public d:Optics,public a:Atlas,p:P){
  this.maskX=Math.round(p.x);this.maskZ=Math.round(p.z)
  this.far=setCover(a,4096,2560,mapBox(0,-4352,57344,35840),false)
  this.centre=setCover(a,2048,2048,mapBox(this.maskX,this.maskZ,1024,1024),true)
  const u={...d.u,grass:value(d.maps.grass),turf:value(d.maps.turf),sand:value(d.maps.sand),shore:value(d.maps.shore),islandColour:value(this.far.tex),islandBox:value(this.far.size),blockColour:value(this.centre.tex),blockBox:value(this.centre.size)}
  this.lawn=new Lawn(d,a.height,u)
  this.banks=new Banks(d,a)
  this.ground=new T.ShaderMaterial({vertexShader:groundVertex,fragmentShader:groundFrag,uniforms:u,side:T.DoubleSide})
  this.ocean=new SeaState(d.scene,u,seaFrag,d.quality<2)
  this.ocean.move(p.x,p.z)
 }
 dispose(){
  this.lawn.dispose();this.banks.dispose()
  for(const m of this.active.values()){m.geometry.dispose();m.removeFromParent()}
  this.active.clear()
  this.centre.tex.dispose()
  this.far.tex.dispose()
  this.ocean.dispose()
  this.ground.dispose()
 }
 private mesh(x:number,z:number,steps:number){
  const g=new T.PlaneGeometry(tile,tile,steps,steps)
  g.rotateX(-Math.PI/2)
  const pt=g.attributes.position
  for(let i=0;i<pt.count;i++){
   const u=pt.getX(i)+x,w=pt.getZ(i)+z
   pt.setXYZ(i,u,this.a.height.y(u,w),w)
  }
  g.computeVertexNormals();g.computeBoundingSphere()
  const m=new T.Mesh(g,this.ground)
  m.renderOrder=44;m.layers.set(L.ground);m.matrixAutoUpdate=false
  this.d.scene.add(m)
  return m
 }
 update(p:P){
  const x=Math.floor(p.x/tile),z=Math.floor(p.z/tile)
  if(Math.abs(p.x-this.maskX)>170||Math.abs(p.z-this.maskZ)>170){
   this.maskX=Math.round(p.x);this.maskZ=Math.round(p.z)
   const b=mapBox(this.maskX,this.maskZ,1024,1024)
   this.centre.size.set(b.left,b.top,1/1024,1/1024)
   coverMap(this.centre.c,this.a,b)
   this.centre.tex.needsUpdate=true
  }
  this.lawn.update()
  if(x===this.tx&&z===this.tz)return
  this.tx=x;this.tz=z;this.banks.update(x,z)
  const alive=new Set<number>()
  this.ocean.move(p.x,p.z)
  for(let dz=-9;dz<=9;dz++)for(let dx=-9;dx<=9;dx++){
   const u=x+dx,v=z+dz,id=v*512+u,r=Math.max(Math.abs(dx),Math.abs(dz))
   const n=r>4?4:r>1?16:32
   if(Math.hypot(dx,dz)>9.78)continue
   alive.add(id)
   const prev=this.active.get(id)
   if(prev){
    if(prev.userData.steps===n)continue
    this.d.scene.remove(prev);prev.geometry.dispose()
   }
   const mesh=this.mesh((u+.5)*tile,(v+.5)*tile,n);mesh.userData.steps=n;this.active.set(id,mesh)
  }
  for(const [id,t] of this.active)if(!alive.has(id)){
   this.d.scene.remove(t);t.geometry.dispose();this.active.delete(id)
  }
 }
}
