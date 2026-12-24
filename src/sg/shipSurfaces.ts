// Shared sky and local point lights, with brass, polished onyx, oiled
// teak and a small wave field confined to the upper-deck swimming pool.
export const shipSurfaces=`
 #ifdef TIDELINE
 vec2 deck=mat2(.590889,-.806753,.806753,.590889)*(w.xz-vec2(870.149,2295.36));
 float interior=smoothstep(6.136,6.24,w.y)*(1.-smoothstep(13.,17.,abs(deck.y)))*(1.-smoothstep(52.,67.,abs(deck.x)));
 if(k==85){
  metal=.153;rough=.327;
  float strip=abs(fract(w.y*.769+.27)-.5);
  tint*=1.-.084*(1.-smoothstep(.002,min(.12,.009+fwidth(w.y)),strip));
 }else if(k==86){
  float angle=pow(1.-abs(dot(V,n)),3.);
  vec2 p=vec2(dot(w.xz,vec2(n.z,-n.x)),w.y);
  vec2 bay=floor(p*vec2(.58,.33));
  float wake=step(.33,hash21(bay));
  em=vec3(.49,.254,.118)*wake*(.07+night*.823)*(1.-angle);
  rough=.098;glass=.84;
 }else if(k==87){
  vec2 p=deck*.84;
  float grain=fb(p*.3+.13*fb(p*3.));
  float veins=sin(grain*44.+p.x+p.y*3.+4.*fb(p*1.2));
  float vein=pow(abs(veins),12.);
  vec2 halfTile=abs(fract(p*.758)-.5);
  float joint=smoothstep(.493,.5,max(halfTile.x,halfTile.y))*(1.-smoothstep(.008,.09,fwidth(p.x)));
  tint*=.719+.228*grain+vein*.071-joint*.316;
  metal=.093;specular=.038;rough=.23;
 }else if(k==60){
  float along=deck.y*6.11;
  float row=floor(along);
  float v=hash21(vec2(row,1.96));
  float lengthwise=deck.x*.378+v;
  float lip=min(.5-abs(fract(along)-.5),(.5-abs(fract(lengthwise)-.5))*13.);
  float bevel=mix(.42+.58*smoothstep(.019,.053,lip),1.,smoothstep(.096,.62,fwidth(along)));
  float fleck=fb(vec2(deck.x*.76,along*23.));
  tint=linearInk(pigment)*bevel*(.532+.368*fleck+.472*v);
  rough=.381-.135*wet*(1.-interior);specular=.05;metal=.104;
 }else if(k==59){
  vec2 p=deck*3.721;
  float f=fb(p+clockTime*.394);
  vec2 normal=vec2(sin(p.y+1.362*clockTime+5.*f),cos(p.x-clockTime*.818+8.*f));
  float foam=.0;
  for(int j=0;j<5;j++){
   vec2 d=w.xz-poolGuest.xy;
   float strength=poolGuest.z;
   if(j<4){
    float lane=float(j);
    vec2 wake=vec2(69.62+(lane-1.5)*2.804,5.36*sin(clockTime*.28+lane*1.747));
    d=deck-wake;
    strength=.672;
   }
   float dist=length(d)+.01;
   float ridge=sin(19.*dist-7.526*clockTime);
   float motion=strength*(1.-smoothstep(.116,1.644,dist));
   normal+=motion*d/dist*(1.124*ridge+.176);
   foam+=smoothstep(.674,.989,ridge)*motion*(.681+.28*normal.y);
  }
  vec2 r=deck*6.722+.15*normal;
  float tile=smoothstep(.443,.497,max(abs(fract(r.x)-.5),abs(fract(r.y)-.5)));
  n=normalize(n+vec3(normal.x,0.,normal.y)*.109);
  tint=mix(vec3(.008,.157,.202),vec3(.033,.57,.492),f);
  float glint=pow(abs(normal.x*normal.y),7.);
  em=tint*(.28+.419*night+.74*glint+.142*tile)+vec3(.216,.492,.521)*foam;
  rough=.089;glass=.31;
 }else if(k==88){
  // Glass floor made up of 12 × 8 flush panels over a rotating
  // compass rose. Keep the dancers' silhouettes legible at night.
  vec2 uv=deck*.938;
  vec2 edge=abs(fract(uv)-.5);
  float tile=1.-smoothstep(.451,.49,max(edge.x,edge.y));
  float a=atan(deck.y,deck.x)+clockTime*.097;
  float r=length(deck);
  float vane=pow(.5+.5*cos(12.*a),7.);
  float pulse=.5+.5*cos(r*2.486-clockTime*2.97);
  float ray=smoothstep(.81,.96,vane)*(1.-smoothstep(1.81,4.1,r));
  float ring=1.-smoothstep(.012,.056,min(abs(r-3.58),abs(r-1.217)));
  float shimmer=.68+.31*cos(.31*clockTime+dot(floor(uv),vec2(.458,1.01)));
  vec3 lagoon=mix(vec3(.019,.089,.198),vec3(.024,.62,.627),shimmer);
  vec3 compass=mix(lagoon,vec3(.96,.46,.123),ring+.72*ray);
  tint=vec3(.009,.022,.039);
  em=tile*compass*(.175+.305*pulse+.22*shimmer+ray*.173);
  em+=vec3(.58,.231,.083)*(1.-tile)*.39;
  specular=.122;metal=.14;rough=.176;
 }else if(k==89){
  tint=mix(tint,vec3(.927,.481,.16),.28);rough=.203;metal=.84;
  em=tint*.129;
 }
 em+=tint*(.165+night*.153)*vec3(1.,.754,.518)*interior;
 #endif
`
