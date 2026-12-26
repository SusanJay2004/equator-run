// Accelerating never uploads a new canvas or changes the geometry. The
// instrument reads the same m/s, gear and engine speed as the rider.
export const lcd=`
float dashNumeral(vec2 p,int num,float aa) {
 int mask=num==0?63:num==1?6:num==2?91:num==3?79:num==4?102:
  num==5?109:num==6?125:num==7?7:num==8?127:num==9?111:80;
 p.x-=.067*(p.y-.5);
 vec2 q=p-.5;
 vec2 r=abs(q);
 float y=q.y>.25?.94:q.y<-.25?.06:.5;
 int h=q.y>.25?1:q.y<-.25?8:64;
 int v=q.x>0.?(q.y>.0?2:4):(q.y>.0?32:16);
 float a=max(abs(p.y-y)-.055,r.x+abs(p.y-y)*1.6-.326);
 float b=max(abs(r.x-.337)*.54-.057,abs(r.y-.222)+abs(r.x-.337)-.196);
 return 1.-smoothstep(-aa,aa,min((mask&h)!=0?a:1.,(mask&v)!=0?b:1.));
}
vec3 bikeDash(vec2 uv){
 float aa=clamp(fwidth(uv.y),.004,.147);
 float v=floor(abs(washer.z)*3.6+.5);
 vec2 label=(uv-vec2(.061,.19))*vec2(5.54,2.);
 vec3 ink=vec3(.008,.019,.034)+vec3(.006,.035,.06)*step(.713,uv.x);
 int n=label.x>2.?int(mod(v,10.)):label.x>1.?int(mod(floor(v*.1),10.)):int(floor(v*.01));
 float dim=label.x<1.&&v<100.||label.x<2.&&v<10.?.115:1.;
 label.x-=clamp(floor(label.x),0.,2.);
 vec3 ice=vec3(.69,.963,1.)*(1.17+.32*day);
 ink+=ice*(dim*dashNumeral(label,n,aa));
 float gear=washer.x;
 vec3 lime=gear<0.?vec3(1.,.217,.029):vec3(.588,1.12,.087);
 ink+=lime*dashNumeral((uv-vec2(.774,.212))*vec2(6.,2.32),int(gear<0.?10.:gear),aa*1.08);
 vec2 bar=(uv-vec2(.058,.766))*vec2(1.117,7.2);
 float lit=step(bar.x,washer.w+.013)*.944+.063;
 vec3 glow=mix(vec3(.036,.917,1.22),vec3(1.25,.105,.015),step(.84,bar.x));
 float inside=1.-smoothstep(.44-aa,.44+aa,max(abs(bar.y-.5),abs(bar.x-.5)));
 ink+=glow*lit*inside*(1.-smoothstep(.339,.51,abs(fract(bar.x*21.)-.5)));
 float brace=1.-smoothstep(.003,.009+aa,abs(uv.y-.114));
 ink+=brace*step(.058,uv.x)*step(uv.x,.66)*mix(vec3(.046,.27,.393),vec3(.691,.043,.004),signals.x);
 return ink;
}
`
