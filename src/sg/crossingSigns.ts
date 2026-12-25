// A traffic signal remains a red, amber and green stack. The timer is
// on a separate head at right angles to it, facing the pedestrian.
export const crossingSigns=`
float stroke(vec2 p,vec2 a,vec2 b){
 vec2 v=b-a;
 return length(p-a-v*sat(dot(p-a,v)/max(.00001,dot(v,v))));
}
float lampMatrix(vec2 cells,float falloff){
 vec2 c=fract(cells)-.5;
 float aa=min(.19,length(fwidth(cells))*.298);
 float led=1.-smoothstep(.293-aa,.374+aa,length(c));
 return mix(.45+1.264*led,1.,falloff);
}
float digit(vec2 p,int n){
 int mask=n==0?63:n==1?6:n==2?91:n==3?79:n==4?102:n==5?109:n==6?125:n==7?7:n==8?127:111;
 p.x-=p.y*.054;
 vec2 a=abs(p);
 float d=2.;
 if((mask&1)!=0)d=min(d,length(vec2(max(.0,a.x-.218),p.y-.481)));
 if((mask&8)!=0)d=min(d,length(vec2(max(.0,a.x-.218),p.y+.481)));
 if((mask&64)!=0)d=min(d,length(vec2(max(.0,a.x-.218),p.y)));
 float dy=abs(a.y-.238);
 if((mask&(p.y>.0?2:4))!=0)d=min(d,length(vec2(p.x-.27,max(.0,dy-.157))));
 if((mask&(p.y>.0?32:16))!=0)d=min(d,length(vec2(p.x+.27,max(.0,dy-.157))));
 return d;
}
vec3 pedestrianHead(float t,vec2 uv,float dist){
 float remain=44.928-t;
 bool go=t>=22.18&&remain>.0;
 bool timer=go&&remain<=16.;
 float flash=timer&&remain<8.4?smoothstep(-.72,.17,cos(remain*6.283)):.0;
 vec3 hue=go?vec3(.008,1.,.394):vec3(1.,.027,.005);
 // Knee and elbow flexion alternates at the nominal walking pace.
 float stride=go?.96*sin(clockTime*7.73):.0;
 float head=go?.098:.0;
 vec2 v=vec2(uv.x-.5,(uv.y-.5)*1.62);
 float aa=clamp(length(fwidth(v))*.69,.004,.165);
 vec2 p=v-vec2(.0,timer?.251:.012);
 p*=timer?1.151:.867;
 vec2 hip=vec2(-head*.39,-.089),shoulder=vec2(head*.395,.203);
 float sdf=min(length(p-vec2(head*.722,.359))-.094,stroke(p,hip,shoulder)-.085);
 for(int i=0;i<2;i++){
  float s=i==0?-1.:1.;
  vec2 knee=go?vec2(hip.x+.043+stride*s*.161,-.257+.039*abs(stride)):vec2(s*.067,-.239);
  vec2 foot=go?vec2(hip.x-.018+stride*s*.232,-.43+.124*max(.0,stride*s)):vec2(s*.112,-.436);
  sdf=min(sdf,stroke(p,hip,knee)-.052);
  sdf=min(sdf,stroke(p,knee,foot)-.045);
  sdf=min(sdf,stroke(p,foot,foot+vec2(go?.064:.041*s,.0))-.037);
  vec2 elbow=shoulder+vec2(go?-.132*stride*s:.148*s,-.094);
  vec2 hand=go?elbow+vec2(.041-.047*stride*s,-.116-.077*stride*s):elbow+vec2(s*.011,-.161);
  sdf=min(sdf,stroke(p,shoulder,elbow)-.042);
  sdf=min(sdf,stroke(p,elbow,hand)-.04);
 }
 float face=(1.-smoothstep(-aa,aa,sdf))*(1.-.788*flash);
 float line=1.-smoothstep(.005,.017+aa,abs(v.y+.704));
 float count=.0;
 if(timer){
  vec2 p=(v+vec2(.0,.425))/.373;
  int n=int(ceil(remain));
  float d=digit(p-vec2(n<10?.0:.424,.0),n%10);
  if(n>=10)d=min(d,digit(p+vec2(.426,.0),n/10));
  count=1.-smoothstep(.062-aa*1.73,.081+aa*1.73,d);
  line*=step(abs(v.x),.439*remain/16.);
 }else line*=step(abs(v.x),.332);
 float grid=lampMatrix(uv*vec2(48.,78.),smoothstep(5.,18.,dist));
 return hue*(max(face,count*.864)*grid+line*.483)*2.47;
}
`
