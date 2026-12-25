// Equator Run looks down -Z at north. Rotate the background with local
// sidereal time. The five bright planets are topocentric samples, the
// fainter pinpricks are a deliberately sparse, stylised star field.
export const firmament=`
uniform vec4 moonOrb,moonPole,libration,planet[5];
uniform sampler2D maria;
vec3 nightField(vec3 v,float fogCover){
 float hazeCut=smoothstep(.03,.231,v.y)*(1.-.89*fogCover)*(1.-rain);
 if(day>.99||hazeCut<.0001)return vec3(0.);
 float s=sin(libration.z),c=cos(libration.z);
 float k=sin(libration.w),h=cos(libration.w);
 float south=v.y*c+v.z*s;
 vec3 eq=vec3(h*south-k*v.x,k*south+h*v.x,s*v.y-c*v.z);
 vec2 cell=vec2(atan(eq.x,eq.y),asin(clamp(eq.z,-1.,1.)))*165.;
 float pix=hash21(floor(cell));
 vec2 shift=vec2(hash21(floor(cell)+65.),hash21(floor(cell)+41.))-.5;
 float r=length(fract(cell)-.5-shift*.53);
 float star=smoothstep(.9897,1.,pix)*exp(-70.*r*r)*(.62+.21*sin(clockTime*1.4+pix*3125.));
 vec3 lit=vec3(.371,.54,.84)*star;
 float pixel=max(.00061,min(.0017,max(length(dFdx(v)),length(dFdy(v)))));
 for(int j=0;j<5;j++){
  float q=dot(v,planet[j].xyz);
  if(q>.99966){
   float range=length(v-planet[j].xyz)/(pixel*(.317+.331*planet[j].w));
   vec3 colour=j==2?vec3(1.,.39,.162):j==1?vec3(1.,.869,.674):vec3(.889,.919,1.);
   lit+=colour*planet[j].w*(exp(-range*range)+.133*exp(-range*range*.053));
  }
 }
 return lit*hazeCut*(1.-day);
}
vec3 moonLight(vec3 v,vec3 sky,float clear){
 vec3 m=normalize(moonOrb.xyz);
 float d=sat(dot(v,m));
 float glow=moonPole.w*(1.-day)*smoothstep(-.056,.081,m.y);
 float fogging=1.-sat(rain+.641*haze);
 vec3 amber=mix(vec3(1.,.441,.151),vec3(.8,.888,1.),smoothstep(.015,.236,m.y));
 vec3 scatter=amber*(.052*pow(d,264.)+.116*pow(d,2023.))*glow*clear*fogging;
 vec3 field=sky+scatter;
 if(d<.99955||m.y<-.011)return field;
 // A restrained lens magnification keeps a distant Moon legible on
 // phones. Relative size tracks the angular diameter during the orbit.
 float radius=moonOrb.w*1.744;
 vec3 delta=(v-m*d)/radius;
 float radial=length(delta);
 float blur=clamp(fwidth(radial)*.653,.012,.154);
 float disk=1.-smoothstep(1.-blur,1.+blur,radial);
 vec3 up=normalize(moonPole.xyz-m*dot(m,moonPole.xyz));
 vec3 right=normalize(cross(m,up));
 vec3 ball=vec3(dot(delta,right),dot(delta,up),sqrt(sat(1.-radial*radial)));
 float s=sin(libration.y),c=cos(libration.y);
 vec2 map=vec2(.5+(atan(ball.x,ball.z*c-ball.y*s)+libration.x)*.15915494,.5+asin(clamp(ball.y*c+ball.z*s,-1.,1.))*.31830989);
 vec3 terrain=textureLod(maria,map,1.).rgb;
 vec3 normal=delta-m*ball.z;
 vec3 sunSide=normalize(solarHorizon-m*dot(solarHorizon,m)+.000003*right);
 float phaseCos=1.-2.*moonPole.w;
 vec3 fromSun=sunSide*sqrt(max(0.,1.-phaseCos*phaseCos))+m*phaseCos;
 float angle=dot(normal,fromSun);
 float sunlightOnMoon=smoothstep(-.047,.105,angle)*(.339+.661*pow(sat(angle),.429));
 vec3 regolith=pow(terrain,vec3(1.74))*vec3(3.24,3.38,3.54);
 vec3 albedo=regolith*(sunlightOnMoon+.038*(1.-moonPole.w))*amber;
 return mix(field,field*mix(.29,1.,day)+albedo*mix(1.046,.451,day),disk*clear*sat(fogging*1.54)*smoothstep(-.011,.014,v.y));
}
`
