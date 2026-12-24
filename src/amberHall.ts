import {Batch,S,type V} from './geometry'
import {amY,amber,levels,ends,apron,doorway,runners,liftZ,doorGap,frontEdge,
 belts,landing,run,stairY,laneU,rails,slabs,posts,beltWidth,boxes,tables,type Bank,type Rail} from './amberPlan'
import {board} from './amberInk'
import {amberStores} from './amberStores'
import {RNG,TAU,max,cos,sin} from './math'
import {DETAIL,FINE} from './layers'
import type {StreetBuilder} from './roads'

const porcelain=0xffe9c1,brass=0xe1ad53,cream=0xffecd1,white=0xfff9eb,stone=0xd5bda4
const ink=0x261e22,chrome=0xc0bdac,silver=0x99a2a4,black=0x181719,red=0xe63117
const jade=0x206761,brown=0x804232,orange=0xee6330,gold=0xffbe58,peach=0xfb9e6e
const accents=[0xc25a35,0x266865,0xa82d42]
const half=Math.PI*.5
function escalator(b:Batch,f:Batch,r:Bank){
 const points=[-landing,-run,run,landing]
 for(let j=1;j<4;j++){
  const v=points[j-1],w=points[j],ya=stairY(r,v),yb=stairY(r,w)
  const beam=(u:number,y:number,width:number,depth:number,c:number,mat:number,detail=false)=>{
   ;(detail?f:b).beam([r.u+u,ya+y,v],[r.u+u,yb+y,w],width,c,mat,depth)
  }
  beam(0,-.269,beltWidth*2-.044,.378,0xb1aba4,S.railSteel)
  beam(0,-.469,2.314,.056,brass,S.bronze)
  beam(0,-.497,.16,.049,cream,S.neon)
  beam(0,-.107,2*beltWidth,.138,0x3c3e41,S.rubber)
  for(const dx of [-beltWidth,0,beltWidth]){
   beam(dx,.061,.221,.476,chrome,S.railSteel)
   beam(dx,.608,.07,.64,0x254746,S.railSteel)
   beam(dx,.612,.089,.039,brass,S.bronze,true)
   beam(dx,.977,.164,.133,black,S.rubber)
   beam(dx,.912,.139,.039,0xffd06f,S.neon)
   const count=j===2?11:3
   for(let k=0;k<count;k++){
    const p=k/count
    f.box(r.u+dx,ya+(yb-ya)*p+.548,v+(w-v)*p,.104,.829,.045,brass,S.bronze)
   }
  }
 }
 for(const dir of ends){
  const y=stairY(r,dir*landing),v=dir*landing
  const a=dir===1?Math.PI:0
  for(const x of [-beltWidth,0,beltWidth]){
   const u=r.u+x
   b.tube([u-.078,y+.57,v],[u+.078,y+.57,v],.418,black,S.rubber,14)
   b.tube([u-.093,y+.57,v],[u+.093,y+.57,v],.335,silver,S.railSteel,14)
   b.box(u,y+.309,v,.229,.51,.654,silver,S.railSteel)
   b.box(u,y+.494,v+.414*dir,.139,.221,.044,0x55ef93,S.neon)
  }
  for(const up of [true,false]){
   const x=laneU(r,up),enter=(dir!==r.dz)===up
   b.box(x,y+.018,v+.589*dir,2.06,.024,1.229,silver,S.railSteel)
   b.tile(x,y+.041,v+.142*dir,2.013,.133,0xffb41b,S.strip)
   for(let k=-6;k<=6;k++)f.tile(x+k*.135,y+.035,v+dir*.687,.033,.849,0x444749,S.rubber)
   const z=v+dir*1.734,signal=enter?0x4dedb4:red
   b.tile(x,y+.015,z,1.624,.839,0x143136,S.enamel)
   if(enter)for(const s of ends)b.tile(x+s*.187,y+.022,z,.559,.139,signal,S.neon,dir*s*.724)
   else b.tile(x,y+.022,z,.695,.103,signal,S.neon)
  }
  // Arrows hang only at the actual lower and upper lobbies.
  const color=accents[r.base+(dir===r.dz?1:0)]
  const mid=r.u,out=dir*10.932,top=y+3.677
  b.box(mid,top,out,4.539,.839,.231,color,S.enamel)
  for(const side of ends){
   b.box(mid+side*1.957,top+1.167,out,.051,1.944,.051,brass,S.bronze)
   const up=(side===r.dz)
   b.label(mid+side*beltWidth*.466,top,out+dir*.124,2.011,.613,a,board+(up?13:14))
   b.box(mid+side*1.083,top-.381,out+dir*.126,1.988,.044,.031,(up===(dir!==r.dz))?0x42f8ad:red,S.neon)
  }
 }
}
function balustrade(b:Batch,f:Batch,r:Rail){
 const w=max(r.w,r.d),a=r.w>r.d?0:half
 const pattern=accents[r.l]
 b.place(r.u,amY(r.l),r.v,a,()=>{
  b.box(0,.131,0,w,.261,.206,pattern,S.enamel)
  b.box(0,.211,0,w,.057,.223,brass,S.bronze)
  b.box(0,.971,0,w,.051,.113,brass,S.bronze)
  b.box(0,1.092,0,w,.103,.176,0x6f331f,S.teak)
  b.box(0,-.174,0,w,.336,.117,cream,S.enamel)
  b.box(0,-.279,0,w,.074,.136,gold,S.neon)
  const count=Math.ceil(w/1.33)
  for(let i=0;i<=count;i++)b.box(w*(i/count-.5),.661,0,.077,.87,.113,brass,S.bronze)
 })
 f.place(r.u,amY(r.l),r.v,a,()=>{
  const count=Math.ceil(w/1.33),len=w/count
  for(let i=0;i<count;i++){
   const x=len*(i+.5)-w/2
   for(const side of ends){
    f.beam([x,.939,0],[x+side*len*.397,.602,0],.032,brass,S.bronze)
    f.beam([x,.277,0],[x+side*len*.397,.602,0],.032,brass,S.bronze)
   }
  }
 })
}
function lifts(b:Batch,f:Batch,l:number){
 for(const x of runners){
  const y=amY(l),z=-liftZ
  b.box(x,y+3.13,z,5.34,6.26,4.23,accents[l],S.enamel)
  b.box(x,y+1.831,z+2.107,3.114,3.662,.276,brass,S.bronze)
  b.box(x,y+1.737,z+2.252,2.791,3.448,.113,black)
  for(const s of ends){
   b.box(x+.676*s,y+1.734,z+2.311,1.308,3.391,.084,silver,S.railSteel)
   b.box(x+1.232*s,y+1.746,z+2.361,.059,3.269,.014,ink,S.rubber)
   b.box(x+2.41*s,y+2.513,z+2.157,.107,5.019,.131,cream,S.neon)
  }
  b.label(x,y+4.143,z+2.126,2.87,.679,Math.PI,board+11)
  b.label(x,y+3.928,z-2.126,3.128,.782,0,board+32+l)
  f.box(x-1.84,y+1.363,z+2.191,.244,.776,.172,ink)
  for(const dir of ends)
   f.tube([x-1.84,y+1.363+.165*dir,z+2.249],[x-1.84,y+1.363+.165*dir,z+2.298],.076,dir===1?0x73faba:peach,S.neon,10)
 }
}
function interior(b:Batch,f:Batch){
 b.tile(0,apron,0,129.9,69.91,0xdec8a6,S.arcadeTile)
 for(const l of levels){
  const y=amY(l)
  if(l)for(const {u,v,w,d} of slabs){
   b.box(u,y-.228,v,w,.433,d,stone,S.soffit)
   b.tile(u,y,v,w,d,0xe9d5b6,S.arcadeTile)
  }
  lifts(b,f,l)
  for(const s of ends){
   for(const u of posts){
    const v=s*10.46
    b.box(u,y+3.034,v,.953,6.111,.953,porcelain,S.enamel)
    b.box(u,y+.627,v,1.026,1.254,1.026,accents[l],S.enamel)
    for(const j of ends){
     b.box(u+j*.445,y+2.831,v,.059,5.66,1.015,brass,S.bronze)
     b.box(u,y+3.241,v+j*.497,.581,3.714,.063,accents[l],S.enamel)
     b.box(u,y+3.241,v+j*.54,.396,3.422,.043,0xeab580,S.strip)
     for(let k=0;k<l+1;k++)b.box(u,y+4.061-k*.639,v+j*.569,.164,.448,.023,white,S.neon)
    }
    b.box(u,y+5.568,v,1.354,.371,1.218,brass,S.bronze)
    b.box(u,y+5.799,v,1.761,.227,1.528,ink)
    b.box(u,y+1.271,v,1.06,.112,1.06,brass,S.bronze)
    b.box(u,y+.117,v,1.071,.225,1.071,ink)
   }
   for(const v of [10.318,20.63]){
    b.box(0,y+5.829,v*s,127.61,.297,.72,stone,S.soffit)
    b.box(0,y+5.658,v*s,127.31,.048,.229,cream,S.neon)
    b.box(0,y+5.582,v*s,127.66,.118,.212,0xbd8a56,S.bronze)
   }
   for(let j=-8;j<=8;j++){
    const x=j*7.357
    b.box(x,y+5.762,s*16.21,4.93,.177,.851,0x472e21,S.enamel)
    b.box(x,y+5.676,s*16.21,4.812,.059,.717,0xffedc2,S.strip)
    for(const t of ends)b.box(x,y+5.638,s*16.21+t*.213,4.659,.047,.078,white,S.neon)
    for(let k=-3;k<=3;k++)f.box(x+.634*k,y+5.604,s*16.21,.062,.047,.672,brass,S.bronze)
   }
   for(const z of [-14.6,14.6]){
    const x=s*48
    b.box(x,y+4.261,z,.236,1.133,4.464,ink)
    b.box(x,y+5.238,z,.081,1.164,.081,black)
    for(const side of ends)b.label(x+side*.127,y+4.275,z,4.343,1.023,side*half,board+32+l)
   }
   for(const edge of ends){
    b.box(s*64.791,y+3.02,edge*(frontEdge+doorGap)*.5,.418,6.04,frontEdge-doorGap,0xffddad,S.enamel)
    b.label(s*64.573,y+2.922,edge*14.413,8.421,2.24,-s*half,board+8+l)
   }
   // Long open windows capped with a high guard, above each street door.
   const window=(yaw:number,x:number,z:number,w:number)=>{
    b.place(x,y,z,yaw,()=>{
     b.box(0,5.349,0,w,1.254,.572,accents[l],S.enamel)
     b.label(0,5.336,-.32,4.207,.91,0,l?board+8+l:board+12)
     if(l){
      b.box(0,.494,0,w,.983,.406,stone,S.enamel)
      b.box(0,1.024,0,w,.117,.527,brass,S.bronze)
      for(let i=-4;i<=4;i++)b.box(i*w*.11,2.875,0,.111,3.654,.17,brass,S.bronze)
     }
    })
   }
   window(-s*half,64.79*s,0,2*doorGap)
   window(s===1?0:Math.PI,0,s*34.794,doorway*2)
   for(const edge of ends){
    b.box(doorway*edge,y+3,s*(35+frontEdge)*.5,.342,6,35-frontEdge,stone,S.enamel)
    b.label((doorway-.182)*edge,y+2.413,s*29.06,4.541,1.646,-edge*half,board+(l?8+l:s===1?4:3))
   }
   for(let k=0;k<3;k++)b.box(0,y+5.763,s*(24+k*4.17),12.041,.073,.18,cream,S.neon)
  }
 }
 for(const r of rails)balustrade(b,f,r)
 for(const r of belts)escalator(b,f,r)
 amberStores(b,f)
}
function kiosks(b:Batch,f:Batch){
 const r=new RNG(33227)
 for(const {u,v} of tables){
  const y=apron,tone=r.pick([jade,0xa64223,red,orange,peach])
  b.cyl(u,y+.726,v,.743,.096,cream,S.enamel,12)
  b.cyl(u,y+.675,v,.747,.028,chrome,S.railSteel,12)
  b.cyl(u,y+.328,v,.137,.656,chrome,S.railSteel,7)
  b.cyl(u,y+.074,v,.339,.13,ink,S.rubber,8)
  for(let j=0;j<4;j++){
   const a=j*half,x=u+cos(a),z=v+sin(a)
   b.cyl(x,y+.437,z,.289,.081,tone,S.enamel,9)
   b.cyl(x,y+.204,z,.069,.404,silver,S.railSteel,7)
   b.cyl(x,y+.037,z,.128,.071,silver,S.railSteel,7)
   const dx=.437*cos(a),dz=.437*sin(a)
   b.beam([u+dx,y+.189,v+dz],[x,y+.198,z],.061,chrome,S.railSteel)
   if(!r.chance(.56))continue
   f.cyl(u+dx,y+.863,v+dz,.106,.169,porcelain,S.enamel,9,.176)
   f.cyl(u+dx,y+.951,v+dz,.161,.017,r.pick([brown,0xa64223,orange]),S.enamel,9)
   for(const sign of ends)f.beam([u+dx-.21,y+.972,v+dz+sign*.021],[u+dx+.194,y+.976,v+dz+sign*.021],.016,brass,S.teak)
  }
  for(const k of ends)f.cyl(u+k*.094,y+.896,v,.073,.24,k===1?red:porcelain,S.enamel,7)
 }
 let n=0
 for(const {u,v} of boxes){
  const y=apron,c=accents[n%3]
  b.box(u,y+.419,v,4.64,.83,1.86,c,S.enamel)
  b.box(u,y+.129,v,4.716,.141,1.94,ink)
  b.box(u,y+.839,v,4.713,.114,1.96,chrome,S.railSteel)
  for(let i=-4;i<=4;i++)for(const s of ends){
   const x=u+.487*i,z=v+s*.369,color=r.pick([red,peach,jade,gold,cream,orange,brown,0x46669c])
   const h=r.range(.521,.863),w=.451
   b.box(x,y+.91+h*.5,z,w,h,.323,color,S.enamel)
   f.box(x,y+.914+h*.5,z,w*.891,h*.901,.364,color,S.enamel)
   f.box(x,y+h+.986,z,.177,.126,.061,black,S.rubber)
   for(const t of ends)f.box(x+t*w*.297,y+.92+h*.5,z,.031,h*.974,.381,ink)
  }
  for(const side of ends){
   b.box(u+side*2.19,y+1.592,v,.11,2.346,.11,brass,S.bronze)
   if(side===1)b.box(u,y+2.715,v,4.557,.69,.214,ink)
   b.label(u,y+2.716,v+side*.125,4.451,.62,side===1?Math.PI:0,board+17+(n%3))
  }
  n++
 }
}
// Each large clock has two dials and a clear aperture between the hands.
// The moving parts are instanced by the same drive as the eight flights.
function hourglass(b:Batch,f:Batch){
 const top=amY(3)
 b.box(0,top-.152,0,129.82,.76,69.82,0xe9c7a2,S.soffit)
 // A milk-glass laylight in a deep timber grid spans the two escalator halls.
 for(const s of ends){
  for(let j=0;j<14;j++){
   const x=s*(1.699+3.252*j)
   b.box(x,top-.564,0,3.096,.074,16.487,j%4<2?0xffe5b3:0xfdcf9a,S.strip)
   b.box(x-1.611*s,top-.773,0,.154,.481,17.576,brown,S.teak)
  }
  for(let i=1;i<=4;i++)b.box(0,top-.818,2.067*i*s,90.63,.388,.134,brown,S.teak)
  const u=s*11.51,y=11.336
  b.tube([u,y,-.274],[u,y,.274],3.912,ink,S.enamel,64)
  for(const sign of ends){
   const z=.289*sign
   b.tube([u,y,z],[u,y,z+.044*sign],3.729,0xffdea3,S.strip,64)
   b.tube([u,y,z+.046*sign],[u,y,z+.065*sign],2.733,0x653628,S.enamel,56)
   b.tube([u,y,z+.066*sign],[u,y,z+.074*sign],2.668,porcelain,S.porcelain,56)
   f.ring([u,y,z+.09*sign],3.806,.102,brass,S.bronze,64,true)
   for(let i=0;i<60;i++){
    const a=TAU*i/60,primary=i%5===0
    const p=(d:number):V=>[u+sin(a)*d,y+cos(a)*d,.387*sign]
    b.beam(p(primary?2.896:3.316),p(3.571),primary?.184:.067,brown,S.enamel)
    if(primary){
     const q=p(3.751)
     b.oval(q[0],q[1],q[2],.103,.103,.108,gold,S.neon,6,4)
    }
   }
   b.label(u,y+1.418,sign*.387,2.664,.668,sign===1?Math.PI:0,board)
   b.label(u,y-1.488,sign*.391,1.968,.529,sign===1?Math.PI:0,board+39)
   b.box(u+sign*1.572,top-2.585,0,.217,4.763,.276,brass,S.bronze)
   b.box(u+sign*.582,top-2.078,0,.086,4.116,.172,black)
  }
  for(const q of [-1,1]){
   const x=s*19.012,v=q*6.831
   b.box(x,top-5.679,v,1.981,7.419,.076,s===1?orange:jade,S.enamel)
   for(let j=0;j<4;j++)b.box(x-.121*j,top-8.561+.411*j,v,1.433-.304*j,.284,.103,0xffdb83,S.strip)
   for(const side of ends){
    b.label(x,top-3.62,v+side*.054,1.913,.729,side===1?Math.PI:0,board+10)
    b.box(x+.84*side,top-1.19,v,.058,1.66,.074,black)
   }
  }
 }
}
export function buildHall(sc:Pick<StreetBuilder,'attach'>){
 const b=new Batch(),f=new Batch()
 b.place(amber.x,0,amber.z,0,()=>f.place(amber.x,0,amber.z,0,()=>{
  interior(b,f);kiosks(b,f);hourglass(b,f)
 }))
 sc.attach(b,DETAIL,211,amber.x,amber.z)
 sc.attach(f,FINE,117,amber.x,amber.z)
}
