import {streetFunctions} from './helios'

// Thin laminated glass, two-sided. The coves and furniture visible behind
// it are geometry, including when looking back from the water reflection.
export const laminateFragment=streetFunctions+`
void main(){
 clipMirror();
 vec3 w=worldPoint;
 vec3 v=cameraPosition-w;
 float dist=length(v);
 v/=max(dist,.001);
 vec3 n=normalize(worldNormal);
 float inside=step(dot(n,v),0.);
 n*=1.-2.*inside;
 float facing=max(.0,dot(n,v));
 vec3 stain=linearInk(pigment);
 float fresnel=power5(1.-facing);
 vec3 ray=reflect(-v,n);
 vec3 env=reflectSky(ray,.082);
 if(planar<.5&&dist<342.&&ray.y>-.18)env=highSky(ray,1.59);
 env=reflectedCity(w,ray,.096,env,.954);
 float shade=shadeAt(w,n);
 vec3 fogged=env*(.45+.47*stain);
 vec3 sun=spec(n,v,.137,vec3(.051))*sunlight*shade;
 float peak=max(max(sun.r,sun.g),sun.b);
 float uv=clamp(finishCode*.01,0.,1.);
 float base=uv+.081*day;
 float second=mix(1.,.478,inside);
 float transmit=clamp((base+.56*fresnel)*second+.173*peak,.039,.879);
 vec3 optical=fogged+sun/max(.11,transmit)+(.045+.13*(1.-day))*stain;
 gl_FragColor=vec4(fog(optical,-v,dist,w.y),transmit);
}`
