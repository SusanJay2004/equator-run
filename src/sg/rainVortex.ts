import * as T from 'three'
import {Batch} from '../geometry'
import {TAU,RNG} from '../math'
import type {Studio} from './atelier'
import {L} from './optics'
import {streetFunctions,streetVertex,timeUniforms} from './helios'

// Four columns of light are attached to the water in world space. The
// reflected lights on the stone and the spray share their phase and energy.
const projection=`
uniform vec4 lightsOn;
uniform vec2 displayAt;
vec3 lanterns(){
 return mat4x3(vec3(.025,.813,1.21),vec3(.16,1.08,.484),vec3(1.49,.57,.04),vec3(1.34,.046,.372))*lightsOn;
}
vec3 palette(float z){
 vec3 a=cos(vec3(2.3,4.7,.56)+z)*.5+.5;
 return a*a*a+vec3(.007,.011,.029);
}
vec3 dye(float a,float h){
 float hour=displayAt.x;
 float petal=sin(a*5.+h*.317-hour*1.463);
 vec3 w=palette(a*2.+h*.265-hour*.782+petal);
 vec4 chords=cos(3.*a+h*.327+.88*petal+vec4(0.,1.57,3.14,4.71)+hour*1.6)*.5+.5;
 float peak=dot(chords*chords,lightsOn);
 w*=.313+.59*petal*petal+peak*.7;
 return w+lanterns()*(.046+peak*.267);
}
`
const veil=streetFunctions+projection+`
void main(){
 clipMirror();
 vec2 dp=worldPoint.xz-vec2(15326.,-8196.);
 float phi=atan(dp.y,dp.x),h=worldPoint.y;
 float t=clockTime,age=1.-coord.y;
 // Water accelerates as it falls. Break up the current into long fibres,
 // turbulent wakes, and small bubbles with distinct advection speeds.
 float fallen=sqrt(max(age,.0)+.00842);
 float stride=coord.x*257.+sin(h*.503+phi*19.+t*2.)*.173;
 vec2 flow=vec2(stride,fallen*15.37-t*5.623);
 float thick=fb(flow*vec2(.214,.618));
 float thin=fb(flow*vec2(.927,.89)+thick);
 float fluid=fb(flow*vec2(.473,1.82)+thin*vec2(.91,.67));
 float warp=thin+.372*thick+.285*fluid;
 float lines=fb(vec2(stride*3.066+warp,flow.y*2.415+thin));
 lines=mix(lines,.46,smoothstep(.156,1.28,fwidth(stride)));
 float q=thick*.35+thin*.24+fluid*.197+lines*.3;
 vec3 view=normalize(cameraPosition-worldPoint);
 vec3 n=normalize(worldNormal);
 float fres=1.-abs(dot(view,n));
 float foam=smoothstep(.162,.921,q)*(.79+.366*lines);
 float white=smoothstep(.46,.867,q);
 float mist=1.-smoothstep(.68,6.56,h+thick-1.);
 vec3 raw=vec3(.047,.188,.236)*(.427+.87*thick)+vec3(.951,1.038,1.16)*foam*foam;
 float rim=pow(fres,3.)*(.28+.411*fluid);
 vec3 skylit=raw*(.41+.9*abs(dot(n,keyDir))+.281*gold)+vec3(.871,.972,1.12)*(rim+.356*white+.16*mist);
 float show=displayAt.y;
 vec3 dyeCol=dye(phi,h+.58*thin);
 float lt=displayAt.x;
 float phase=show*smoothstep(.5,3.,lt);
 float lightNight=1.-day;
 vec3 shade=mix( vec3(.009,.023,.057)+vec3(.038,.071,.135)*foam,skylit,day*(1.-.81*phase));
 float bands=1.-abs(sin(phi*6.+.33*sin(h*.48-lt*1.4)+h*.396+lt*1.288+thin*.361));
 float thread=bands*bands;thread*=thread*thread;
 float ring=1.-abs(fract((h-.831*fluid)*.099+lt*.441)*2.-1.);
 ring=smoothstep(.82,1.,ring)*show;
 float petals=.92+thread*.765+2.178*ring;
 float scene=max(lightNight,phase);
 vec3 electric=dyeCol*petals*(.052+.513*foam+.219*mist);
 shade+=electric*scene;
 float glint=smoothstep(.682,.911,lines*.53+thin*.23+fluid*.37);
 shade+=vec3(.723,.949,1.)*(glint*(.084+.75*day)+rim*.093+.041*mist);
 float alpha=.085+.512*foam+.172*white+mist*.193+.18*phase;
 gl_FragColor=vec4(shade,min(.93,alpha));
}
`
// The atrium slab sits above street-mirror height. Trace a second reflected
// ray against the local cylindrical water instead of reflecting the road.
const stone=streetFunctions+projection+`
void main(){
 clipMirror();
 vec3 v=normalize(cameraPosition-worldPoint);
 vec2 p=worldPoint.xz-vec2(15326.,-8196.);
 float l=length(p);
 vec2 uv=mat2(.92046,-.39087,.39087,.92046)*p/1.36;
 vec2 tile=floor(uv);
 vec2 st=abs(fract(uv)-.5);
 vec2 aa=clamp(fwidth(uv),.0007,.167);
 vec2 seam=smoothstep(.498-aa*.5,.501+aa,st);
 float border=max(seam.x,seam.y);
 float bowl=1.-smoothstep(8.73,10.33,l);
 float sheen=fb(uv*.47+fb(uv*3.113))*.55+fb(uv*8.381)*.31+fb(floor(uv*338.))*.114;
 float base=.61+.056*hash21(tile)+.36*sheen-.49*border;
 float inlay=(1.-smoothstep(.028,.047,abs(l-14.78)))+(1.-smoothstep(.027,.059,abs(l-18.47)));
 vec3 pigment=mix(vec3(.295,.254,.213),vec3(.483,.241,.074),inlay);
 vec3 up=vec3(0.,1.,0.);
 float s=shadeAt(worldPoint,up);
 vec3 col=pigment*base*mix(.91,.544,bowl)*(ambient*.841+sunDiffuse(up,s)*.72);
 vec3 r=reflect(-v,up);
 float roll=fb(uv*69.)-.5;
 vec2 ray=normalize(r.xz+vec2(.014,.011)*roll);
 float march=dot(-p,ray);
 float b=length(p+ray*max(march,0.));
 float dist=max(.01,march-sqrt(max(0.,23.41-b*b)));
 float y=r.y*dist/max(.031,length(r.xz));
 vec2 hit=p+ray*dist;
 float alpha=(1.-smoothstep(3.04,6.71,b+roll*.63))*(1.-smoothstep(30.,43.,y));
 float ang=atan(hit.y,hit.x);
 vec3 lamp=dye(ang,y+roll*1.38);
 float on=max(displayAt.y,1.-day);
 vec3 backdrop=mix(vec3(.053,.096,.13),vec3(.367,.441,.537),day)*(.44+.713*sheen);
 vec3 water=mix(vec3(.631,.76,.827),lamp*.721,on)*(.59+.284*roll+.391*sheen);
 vec3 reflection=mix(backdrop,water,alpha);
 float specular=.123+.515*power5(sat(1.-v.y));
 col=mix(col,reflection,specular*base);
 float splash=1.-smoothstep(9.,22.,l);
 col+=splash*(dye(atan(p.y,p.x),0.)*.091+lanterns()*.078)*on;
 col+=vec3(.047,.16,.23)*splash*(1.-day);
 gl_FragColor=vec4(col,1.);
}
`
const mistVert=timeUniforms+`
attribute vec4 seed;
uniform float pixelRatio;
varying vec2 puff;
void main(){
 float t=fract(seed.x+clockTime*seed.z);
 vec3 p=position;
 p.xz+=normalize(position.xz-vec2(15326.,-8196.))*t*seed.y;
 p.y+=t*t*seed.w+sin(3.14159*t)*.709;
 vec4 eye=viewMatrix*vec4(p,1.);
 gl_Position=projectionMatrix*eye;
 gl_PointSize=clamp(pixelRatio*projectionMatrix[1][1]*(207.+t*376.)/max(1.,-eye.z),.1,191.);
 puff=vec2(smoothstep(0.,.23,t)*(1.-smoothstep(.417,1.,t))*(1.-smoothstep(49.,157.,-eye.z)),seed.x);
}
`
const mistFrag=timeUniforms+projection+`
varying vec2 puff;
void main(){
 vec2 p=gl_PointCoord-.5;
 float density=sat(1.-dot(p,p)*4.);
 float froth=fb(p*4.+puff.y*29.);
 vec3 lit=mix(vec3(.753,.872,.971),.037+dye(puff.y*6.28,1.)*.246,max(displayAt.y,1.-day));
 gl_FragColor=vec4(lit,density*density*(.048+froth*.083)*puff.x);
}
`
export function rainVortex(q:Studio,curtain:Batch,slab:Batch){
 const lights=new T.Vector4(),phase=new T.Vector2()
 const u={...q.d.u,lightsOn:{value:lights},displayAt:{value:phase}}
 q.tick.push(t=>{
  const c=q.city.concert
  phase.set(c?c.elapsed:t*.414,c?1:0)
  if(!c){lights.set(0,0,0,0);return}
  const pulse=(x:number)=>Math.max(0,1-Math.abs(c.elapsed-x)*1.563)**2
  lights.set(pulse(c.lights[0]),pulse(c.lights[1]),pulse(c.lights[2]),pulse(c.lights[3]))
 })
 const material=new T.ShaderMaterial({uniforms:u,vertexShader:streetVertex,fragmentShader:veil,transparent:true,depthWrite:false,side:T.DoubleSide})
 const marble=new T.ShaderMaterial({uniforms:u,vertexShader:streetVertex,fragmentShader:stone,side:T.DoubleSide})
 const falls=q.chunk.static(curtain,material,L.halo,41)
 if(falls)falls.renderOrder=41
 q.chunk.static(slab,marble,L.solid)
 const shape=new T.BufferGeometry(),rng=new RNG(19739)
 const pos:number[]=[],seed:number[]=[]
 for(let i=0;i<694;i++){
  const a=i/694*TAU,r=rng.range(3.7,5.089)
  pos.push(15326+Math.cos(a)*r,rng.range(.61,1.628),-8196+Math.sin(a)*r)
  seed.push(rng.next(),rng.range(1.4,4.3),rng.range(.232,.46),rng.range(.51,3.24))
 }
 shape.setAttribute('position',new T.Float32BufferAttribute(pos,3))
 shape.setAttribute('seed',new T.Float32BufferAttribute(seed,4))
 const mat=new T.ShaderMaterial({uniforms:u,vertexShader:mistVert,fragmentShader:mistFrag,transparent:true,depthWrite:false})
 const spray=q.chunk.add(new T.Points(shape,mat),L.halo,()=>{mat.dispose();shape.dispose()})
 spray.renderOrder=44
 q.chunk.cleanup(()=>{material.dispose();marble.dispose()})
}
