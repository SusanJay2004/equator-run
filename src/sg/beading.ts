import {sweep} from './blades'

// A stable population of domed beads with a moving contact line. Coordinates
// come from the glazing and paint, so orbiting the camera doesn't move the rain.
export const beading=`
uniform vec4 washer;
vec4 droplets(vec2 p,float load,float slant){
 vec2 pixel=fwidth(p);
 float far=1.-smoothstep(.424,1.022,max(pixel.x,pixel.y));
 vec2 cell=floor(p);
 float seed=hash21(cell);
 vec2 shift=vec2(hash21(cell+37.13),hash21(cell-91.33))-.5;
 vec2 st=fract(p)-.5-.46*shift;
 float swell=fract(seed*29.183+clockTime*rain*.38);
 st.x+=st.y*slant;
 st.y+=.094*(swell*swell-.5);
 float r=.069+.198*seed*seed;
 r*=.36+.639*load;
 vec2 normal=st/r;
 float d=length(st),feather=clamp(.39*(pixel.x+pixel.y),.012,.143);
 float area=far*(1.-smoothstep(r-feather,r+feather,d));
 area*=smoothstep(.09,.28,seed+load*.22)*smoothstep(.03,.51,load);
 float bead=exp(-dot(normal-vec2(-.34,.331),normal-vec2(-.34,.331))*8.13);
 bead+=.39*smoothstep(.09,.87,d/r)*sat(-normal.y);
 return vec4(normal*area,area,bead*area);
}
#ifdef WINDOWS
float passage(vec2 uv,float hinge,float phase){
 vec2 p=(uv-vec2(hinge,${sweep.sill}))*vec2(${sweep.width},${sweep.height});
 float r=length(p);
 float alpha=(atan(p.y,-p.x)-${sweep.start})/${sweep.travel};
 float touch=acos(1.-2.*sat(alpha))/6.2831853;
 // There are two contacts per cycle, once on the outward leg and once
 // on the return. Reconstruct film thickness since the latest pass.
 float since=min(fract(phase-touch),fract(phase+touch));
 float inArc=smoothstep(${sweep.heel-.004},${sweep.heel+.003},r)*(1.-smoothstep(${sweep.tip-.004},${sweep.tip+.004},r));
 inArc*=smoothstep(-.01,.015,alpha)*(1.-smoothstep(.996,1.01,alpha));
 return mix(1.,.077+.69*smoothstep(.013,.663,since),inArc);
}
vec4 drizzle(vec2 uv,bool front,float amount){
 float phase=washer.x;
 vec2 p=uv*vec2(71.,48.);
 float load=amount;
 if(front){
  load*=min(passage(uv,${sweep.pivots[0]},phase),passage(uv,${sweep.pivots[1]},phase));
 }
 float lean=front?.037:.15+.0074*washer.z;
 vec4 coarse=droplets(p,load,lean);
 vec4 small=droplets(p*2.314+vec2(13.27,56.11),load,lean);
 return coarse+small*.654;
}
#endif
`
