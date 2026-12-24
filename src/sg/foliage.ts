import {streetFunctions} from './helios'
export const crownSample=`
uniform sampler2D branches,canopies;
vec4 leaflet(vec2 st,float code){
 vec4 c;
 if(code<.5){
  c=texture2D(branches,st);
  float illum=min(c.r,min(c.g,c.b));
  c.a*=1.-smoothstep(.38,.66,illum);
 }else c=texture2D(canopies,st);
 return c;
}
`
export const crownDepth=crownSample+`
varying vec2 coord;
varying float finishCode;
void main(){
 if(leaflet(coord,finishCode).a<.61)discard;
 gl_FragColor=vec4(0.);
}`
export const crownFrag=streetFunctions+crownSample+`
uniform vec4 focusAt;
void main(){
 vec4 sampleLeaf=leaflet(coord,finishCode);
 float dist=length(worldPoint-cameraPosition);
 // Fade only leaf fragments intruding between the orbit camera and
 // the occupied vehicle. The fronds still cast their complete shadows.
 if(focusAt.w>.0&&dist<42.){
  vec3 axis=focusAt.xyz-cameraPosition;
  float a=dot(worldPoint-cameraPosition,axis)/max(.013,dot(axis,axis));
  float cone=length(worldPoint-cameraPosition-axis*sat(a));
  float edge=mix(2.05,focusAt.w,sat(a));
  float screen=smoothstep(.627,1.,cone/edge);
  float behind=smoothstep(.85,1.181,a);
  float keep=max(screen,behind)*smoothstep(.863,2.021,dist);
  if(keep<.012||keep<.998&&keep<hash21(floor(gl_FragCoord.xy)))discard;
 }
 float coverage=mix(.729,.467,smoothstep(60.,208.,dist));
 if(sampleLeaf.a<coverage)discard;
 clipMirror();
 vec3 N=normalize(worldNormal),v=normalize(cameraPosition-worldPoint);
 float facing=max(.0,dot(N,keyDir));
 float shade=shadeAt(worldPoint,N);
 float ray=pow(sat(dot(-v,keyDir)),4.);
 float back=sat(-dot(keyDir,N));
 vec3 texel=sampleLeaf.rgb*mix(.76,1.,smoothstep(.612,.899,sampleLeaf.a));
 vec3 ink=linearInk(texel*pigment);
 float verdure=smoothstep(.93,1.2,ink.g/max(ink.r,.001));
 ink*=mix(vec3(1.0,1.,1.),vec3(.841,.792,1.15),verdure);
 ink+=vec3(.001,.006,.007);
 vec3 sky=ambient*(.345+.357*sat(.4+.6*N.y))+.214*deckLight;
 vec3 sun=sunlight*(.048+shade*(.132+.88*facing+.259*back+.58*ray));
 vec3 lit=ink*(sky+sun+headlights(worldPoint,N));
 lit+=.058*shade*sunlight*power5(1.-sat(abs(dot(v,N))))*(.6+wet);
 lit+=lamp(worldPoint,N,v,.75,.727)*ink;
 lit+=(1.-day)*ink*vec3(.126,.148,.211);
 gl_FragColor=vec4(fog(lit,-v,dist,worldPoint.y),1.);
}`
