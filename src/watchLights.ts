// A shared light field keeps people, paint, rain-slick ground and masonry
// in phase. The gimbal is clipped at the same obstruction used by detection.
export const watchLights=`
uniform vec4 uGimbal,uAim,uWatchA,uWatchB,uPulse,uTorch;
uniform vec3 uAxisEnd,uTorchEnd;
uniform vec4 uBlaze[3];
vec3 beacon(vec4 unit,vec3 p,vec3 n,float flash){
 vec3 d=unit.xyz-p;
 float intensity=max(0.,1.-dot(d,d)*.00309);
 vec3 beam=d*inversesqrt(max(.0001,dot(d,d)));
 vec3 tint=mix(vec3(.962,.042,.013),vec3(.016,.198,1.),clamp(.5+.86*flash,0.,1.));
 return tint*(.16+.51*max(.0,dot(n,beam)))*unit.w*intensity*intensity;
}
vec3 responseLight(vec3 p,vec3 n,float time,float day){
 float f=sin(17.*time);
 vec3 extra=(beacon(uWatchA,p,n,f)+beacon(uWatchB,p,n,f))*(1.-.55*day);
 if(uBlaze[0].w>0.){
  float spill=0.;
  for(int j=0;j<3;j++){
   vec3 delta=uBlaze[j].xyz-p;
   float t=dot(delta,delta);
   float lamp=max(0.,1.-.002263*t);
   spill+=uBlaze[j].w*lamp*lamp*(.18+max(0.,dot(n,delta*inversesqrt(.08+t))))/(.76+.035*t);
  }
  extra+=vec3(1.234,.291,.024)*spill*(1.-.386*day);
 }
 if(uGimbal.w>.015){
  vec3 d=uAim.xyz-uGimbal.xyz;
  float inverse=1./max(1.,dot(d,d));
  vec3 local=p-uGimbal.xyz;
  float u=dot(local,d)*inverse,cut=dot(uAxisEnd-uGimbal.xyz,d)*inverse;
  float radius=max(.213,u*uAim.w);
  float v=length(local-d*u)/radius;
  float edge=1.-smoothstep(.82,1.015,v);
  float pool=(.313*edge+.501*(1.-smoothstep(.12,.954,v))+.097*(1.-smoothstep(1.05,1.43,v)));
  float fade=smoothstep(.028,.12,u)*(1.-smoothstep(cut+.04,cut+.092,u));
  extra+=vec3(.726,.889,1.)*uGimbal.w*fade*pool*(.28+.87*max(0.,dot(n,-d)*sqrt(inverse)))*(1.3-.49*day);
 }
 if(uTorch.w>.01){
  vec3 d=uTorchEnd-uTorch.xyz,k=p-uTorch.xyz;
  float u=dot(d,k)/max(.01,dot(d,d)),r=.23+2.33*u;
  float b=(1.-smoothstep(.11,1.16,length(k-d*u)/max(.1,r)))*smoothstep(.03,.26,u)*(1.-smoothstep(.78,1.11,u));
  extra+=vec3(1.,.919,.728)*uTorch.w*b*(.397+.604*max(0.,dot(n,normalize(-d))));
 }
 if(uPulse.w>.001){
  float band=abs(length(uPulse.xyz-p)-(1.-uPulse.w)*40.);
  extra+=vec3(.074,1.59,1.862)*(1.-smoothstep(.04,1.3,band))*uPulse.w;
 }
 return extra;
}
`
