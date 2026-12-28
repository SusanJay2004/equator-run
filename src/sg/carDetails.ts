import {Batch,type V,add} from '../geometry'
import {cos,sin,TAU} from '../math'
import {pipe} from './loft'

// Thin enamel on a turned metal cap. The post runs back into the
// curved body, including the concave boot of the long wheelbase saloon.
export function crest(b:Batch,x:number,y:number,z:number,side:number,id:number){
 const kind=id%4
 const local=(u:number,v:number,d:number):V=>[x+u,y+v,z+side*d]
 const black=0x131720,silver=0xe8edf3
 const trim=kind===0?0xf5c880:kind===1?0xe6ecf1:kind===2?0xb8dfef:0xe9d8bd
 b.tube(local(0,0,-.084),local(0,0,-.008),.024,black,3,10,.032)
 b.tube(local(0,0,-.011),local(0,0,.001),.044,0x676d73,4,20,.041)
 b.tube(local(0,0,.001),local(0,0,.005),.039,0x141b28,212,20,.036)
 const ring=(s:number)=>local(.0399*cos(TAU*s),.0399*sin(TAU*s),.0022)
 pipe(b,ring,24,.0026,trim,213,5)
 const stroke=(a:number,c:number,d:number,e:number,w=.0047,ink=silver)=>{
  b.beam(local(a,c,.007),local(d,e,.007),w,ink,213,.0041)
 }
 if(kind===0){
  for(let j=0;j<4;j++){
   const theta=TAU*j/4,rx=cos(theta),ry=sin(theta)
   const u=rx*.031,v=ry*.031
   stroke(u,v,rx*.004+ry*.009,ry*.004-rx*.009,.0041,trim)
   stroke(u,v,rx*.004-ry*.009,ry*.004+rx*.009,.0031)
  }
 }else if(kind===1){
  for(const k of [-1,1]){
   stroke(k*.031,.012,0,-.019,.0069)
   stroke(k*.048,.021,k*.012,.012,.0046,trim)
   stroke(k*.012,.012,0,0,.0042,trim)
  }
 }else if(kind===2){
  stroke(-.027,-.019,-.006,.021,.0051)
  stroke(-.006,.021,.028,-.014,.0051)
  stroke(-.005,-.006,.006,.008,.0041,trim)
  stroke(-.051,.002,.05,.002,.0039,trim)
 }else{
  for(const s of [-1,1]){
   stroke(s*.02,-.009,0,.026)
   stroke(s*.02,-.009,0,-.026)
  }
  stroke(-.029,-.003,.028,-.003,.004,trim)
 }
}

/** Sockets with a dark ring, reflective bowl, dichroic inner glass and
 * a small emissive element. Tilt follows the outer corner of the car.
 * The housing is included in the body mesh, without additional draws. */
export function projector(b:Batch,c:V,normal:V,r:number,front:boolean,on:number){
 const at=(v:number):V=>add(c,[normal[0]*v,normal[1]*v,normal[2]*v])
 const polar=(v:number,u:number,h:number):V=>{
  const p=at(v)
  return [p[0]+normal[2]*u,p[1]+h,p[2]-normal[0]*u]
 }
 const shell=front?0x1b2536:0x49121a
 const lens=front?0x5883a6:0xb31816
 const beam=front?0xcdefff:0xff230d
 const full=r>.044,n=full?18:10
 b.tube(at(-r*.811),at(-r*.053),r*.932,shell,3,n,r*1.065)
 b.tube(at(-r*.054),at(0),r*1.06,front?0xe3eafa:0xd4603f,4,n,r)
 b.tube(at(.0004),at(r*.082),r*.846,lens,253,n,r*.739)
 b.tube(at(r*.082+.0002),at(r*.107),r*.523,beam,on,n,r*.469)
 if(full){
  const ring=(f:number)=>polar(.0011,cos(f*TAU)*r*.892,sin(f*TAU)*r*.892)
  pipe(b,ring,n,.0022,shell,3,4)
  for(let j=0;j<12;j++){
   const phase=TAU*j/12,x=cos(phase),h=sin(phase)
   b.beam(polar(r*.087,x*r*.616,h*r*.616),polar(r*.063,x*r*.778,h*r*.778),.0024,0xe1f3ff,4)
  }
 }
}
