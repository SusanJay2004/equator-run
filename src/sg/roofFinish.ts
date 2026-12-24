export const roofFinish=`
 if(k==156){
  // Laminated PV panels. The bus bars and gaskets fade independently.
  vec2 grid=m*vec2(.931,.529);
  vec2 edge=abs(fract(grid)-.5);
  vec2 aa=clamp(fwidth(grid),.002,.55);
  vec2 gap=smoothstep(.475-aa,.475+aa,edge);
  vec2 bus=smoothstep(vec2(.427),vec2(.496),abs(fract(grid*vec2(5.,9.))-.5))*(1.-smoothstep(.023,.132,aa));
  float cell=hash21(floor(grid));
  float line=max(gap.x,gap.y)*(1.-smoothstep(.076,.31,max(aa.x,aa.y)));
  tint=tint*(.74+cell*.452)+vec3(.038,.064,.082)*max(bus.x,bus.y);
  tint=mix(tint,vec3(.351,.402,.427),line*.75);
  glass=.253;rough=.204+.084*cell;specular=.084;metal=.238;
 }else if(k==157){
  // Rows of unglazed clay. The tiny horizontal overlap catches the sun.
  vec2 grid=m*vec2(3.04,4.61),aa=fwidth(grid);
  vec2 local=fract(grid);
  float fade=1.-smoothstep(.16,.83,max(aa.x,aa.y));
  vec2 tilt=vec2((smoothstep(.86,1.,local.x)-.12)*.53,sin(local.y*6.283185)*.65);
  tint*=.76+.294*hash21(floor(grid))+.133*fb(m*.232)+fade*(tilt.y*.38+tilt.x*.57);
  n=normalMap(n,normalize(vec3(tilt,1.)),m,fade*.817);
  rough=.683-.306*wet;
 }else if(k==158){
  vec2 p=m-.5;
  float dist=length(p);
  float blade=sin(atan(p.x,p.y)*9.+dist*7.-clockTime*6.7);
  tint=mix(tint*.35,vec3(.054,.069,.082)*(.59+.387*blade),smoothstep(.05,.078,dist));
  tint+=.16*smoothstep(.64,.98,cos(dist*232.))*(1.-smoothstep(.001,.05,fwidth(dist)));
  metal=.82;rough=.435;
 }else if(k==159){
  float grass=fb(w.xz*.69)+.675*fb(w.xz*1.67);
  tint*=.417+.775*grass;
  rough=.89;
 }`
