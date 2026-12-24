import * as T from 'three'
import {RNG} from './math'
import {FX,REFLECT} from './layers'

// The fraction of flight is evaluated at the time each drop left the nozzle.
// A change of pressure travels up through the jets instead of stretching them.
const vertex=`
uniform float t,density,flowGain;
attribute vec2 phase;
varying vec3 tone;
varying float opacity;
vec3 tint(float h){
 return .63+.57*cos(6.283185*(h+vec3(.0,.64,.34)));
}
void main(){
 float slot=position.x, seed=position.z, layer=phase.x;
 float index=slot/26.;
 float life=mix(2.45,1.548,layer);
 float q=fract(t/life+position.y);
 float tt=t-life*q;
 float act=floor(max(0.,tt)/16.);
 float pulse=.5+.5*sin(tt*3.14159-abs(slot)*.52);
 float moving=.5+.5*sin(3.14159*(slot*.109-tt));
 float axis=.5+.5*cos(tt*1.57);
 float amp=mix(moving,pulse,axis);
 float height=mix(5.+18.*amp+7.*abs(index),1.2+8.*(1.-amp),layer);
 height*=smoothstep(-1.5,.6,tt)*(1.-smoothstep(77.,80.,tt))*(.61+.48*pow(abs(index),1.243));
 float flow=sin(tt*1.571+slot*.21);
 float wave=sin(tt*3.14159+slot*.47);
 float w=phase.y*6.28+t*1.61+slot*1.215;
 float width=(.089+q*.375+q*q*.644)*seed;
 vec3 p=vec3(slot*2.09,-1.327,-1.+layer*15.-9.*(1.-index*index));
 p.y+=4.*q*(1.-q)*height;
 p.x+=q*(flow*11.-index*4.+layer*wave*8.);
 p.z+=q*(6.71+wave*1.09-16.*layer);
 p+=width*vec3(cos(w),sin(w),cos(3.13*w));
 vec3 rose=vec3(1.,.044,.339),teal=vec3(.087,1.,.831),gold=vec3(1.,.431,.061),ice=vec3(.123,.325,1.);
 float shift=.51+.39*sin(index*5.+axis*2.3+.569*t+layer*2.214);
 if(act<.5)tone=mix(rose,vec3(.62,.063,1.),shift);
 else if(act<1.5)tone=mix(ice,teal,shift);
 else if(act<2.5)tone=mix(gold,rose,shift);
 else if(act<3.5)tone=mix(ice,vec3(.781,.147,.881),shift);
 else tone=mix(teal,rose,smoothstep(-.16,.33,index+.137*wave));
 tone=mix(tone,vec3(1.),.17*pow(1.-q,6.)+.054*seed);
 float r=.314+q*(.338+seed*.54);
 opacity=flowGain*(.372-.198*q)*(.689+.495*pulse)*(1.-seed*.46);
 if(layer>.5)opacity*=.74;
 if(height<.2)opacity=0.;
 if(t>78.)opacity*=1.-smoothstep(78.,80.,t);
 vec4 m=modelViewMatrix*vec4(p,1.);
 gl_Position=projectionMatrix*m;
 gl_PointSize=clamp(r*density/max(.01,-m.z),1.,72.);
}`
const fragment=`
varying vec3 tone;
varying float opacity;
void main(){
 vec2 c=gl_PointCoord-.5;
 float r=dot(c,c);
 if(r>.25)discard;
 float a=opacity*(1.-smoothstep(.0,.25,r));
 gl_FragColor=vec4(tone*1.32,a);
}`
export class Waltz{
 drops:T.Points
 time={value:0};density={value:1100};gain={value:1}
 constructor(group:T.Group){
  const r=new RNG(11103),pos=[],phase=[]
  for(let q=0;q<2;q++)for(let i=-26;i<=26;i++)for(let j=0;j<266;j++){
   pos.push(i,(j+r.next())/266,Math.sqrt(r.next()))
   phase.push(q,r.next())
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  geo.setAttribute('phase',new T.Float32BufferAttribute(phase,2))
  const mat=new T.ShaderMaterial({vertexShader:vertex,fragmentShader:fragment,uniforms:{t:this.time,density:this.density,flowGain:this.gain},blending:T.AdditiveBlending,transparent:true,depthWrite:false})
  const m=this.drops=new T.Points(geo,mat)
  m.frustumCulled=false;m.renderOrder=55;m.layers.set(FX);m.layers.enable(REFLECT);group.add(m)
 }
}
