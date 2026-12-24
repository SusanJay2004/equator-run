import * as T from 'three'
import {Batch,V,add,between,sub,cross,unit,color} from '../geometry'
import {lerp,clamp,cos,sin,smooth,RNG,TAU} from '../math'
import {Variant,material as M,tailor,lining,belt,shell,piping,skin,lip,shoe,hair,print,pearl,black} from '../seams'
import {tailoring} from '../tailor'
import {streetwear} from '../streetwear'
import {npcLook,design,Garment} from '../silhouette'
import {Faces,conform,surfaceMesh} from './facialMesh'
import {offset} from './coach'
import {pi,pipe,sculpt,bezier,arc,changeY,smoothChain} from './loft'
const ink=0x19171d
export function residentFace(id:number,faces:Faces){
 const {points,quads,rims}=faces.heads,v=points[id],man=id%2>0
 const neck=v.map(([x,y,z]):V=>{
  const m=smooth(-.039,.016,y)
  return [x*(.47+.53*m),y-.037*(1-m),z*(.324+.676*m)+(1-m)*.015]
 })
 const skinMesh=surfaceMesh(neck,quads,skin,21)
 const pc=skinMesh.getAttribute('position')
 const uv=skinMesh.getAttribute('uv')
 for(let i=0;i<pc.count;i++)uv.setXY(i,pc.getX(i),pc.getY(i))
 const b=new Batch(),surface=conform(v,quads)
 for(const k of [-1,1]){
  const [top,lower]=rims.map(q=>smoothChain(q.slice(k>0?0:q.length>>1,k>0?q.length>>1:q.length).map(j=>v[j])))
  sculpt(b,(s,t)=>{
   const q=between(lower(s),top(s),t)
   return offset(q,0,0,-.00067-.00131*sin(pi*s)*sin(pi*t))
  },10,5,0x5a3b2e,22,k>0)
  pipe(b,t=>offset(top(t),0,.00038,-.00068),12,man?.001:.00135,ink,M.brow,4)
  pipe(b,t=>offset(lower(t),0,0,-.000321),10,.00039,0x643a33,M.brow,4)
  const brow=(s:number,t:number):V=>{
   const x=k*(.013+.046*s)
   const h=(man?.00666:.0051)*(.43+.57*(1-s**5))
   const y=.128+(t-.5)*h+.0063*sin(s*pi*.9)-.003*(s+.025)-(man?.002:0)
   return [x,y,surface(x,y)-.00064]
  }
  sculpt(b,brow,11,2,hair,M.brow,k>0)
 }
 b.oval(0,[.048,.045,.048,.046][id],-.078,.027,.011,.012,0x281620,M.shade,9,5)
 return join([[1,skinMesh],[1,b.geometry()]])
}
function join(parts:[number,T.BufferGeometry][]){
 const geom=new T.InstancedBufferGeometry()
 let n=0,m=0
 for(const [,g] of parts){n+=g.getAttribute('position').count;m+=g.getIndex()!.count}
 const data=new Float32Array(n*13),index=n<65536?new Uint16Array(m):new Uint32Array(m)
 let offset=0,head=0
 for(const [j,g] of parts){
  const p=g.getAttribute('position'),dir=g.getAttribute('normal'),rgb=g.getAttribute('tint'),tex=g.getAttribute('uv'),finish=g.getAttribute('surface')
  for(let i=0;i<p.count;i++){
   const t=13*(i+offset)
   data[t]=p.getX(i);data[t+1]=p.getY(i);data[t+2]=p.getZ(i)
   data[t+3]=dir.getX(i);data[t+4]=dir.getY(i);data[t+5]=dir.getZ(i)
   data[t+6]=rgb.getX(i);data[t+7]=rgb.getY(i);data[t+8]=rgb.getZ(i)
   data[t+9]=tex.getX(i);data[t+10]=tex.getY(i);data[t+11]=finish.getX(i);data[t+12]=j
  }
  for(const v of g.getIndex()!.array)index[head++]=offset+v
  offset+=p.count
  g.dispose()
 }
 const buf=new T.InterleavedBuffer(data,13)
 for(const [a,n,k] of [['position',3,0],['normal',3,3],['tint',3,6],['uv',2,9],['surface',1,11],['joint',1,12]] as const)
  geom.setAttribute(a,new T.InterleavedBufferAttribute(buf,n,k))
 geom.setIndex(new T.BufferAttribute(index,1))
 return geom
}
function headwear(head:Batch,q:Variant){
 const {style,femme,design}=q
 const near=q.level===2
 const n=near?28:12
 if(!near){
  tailor(head,[[.0,.032,.031,-.061],[.033,.064,.072,-.036],[.091,.079,.101,-.014],[.149,.081,.096,-.006],[.199,.06,.07]],skin,M.face,10,true)
  for(const k of [-1,1]){
   head.beam([k*.015,.117,-.111],[k*.05,.117,-.093],.007,ink,M.brow)
   head.beam([k*.016,.132,-.106],[k*.055,.132,-.082],.006,hair,M.brow)
  }
  head.oval(0,.049,-.109,.023,.005,.004,lip,M.cheek,7,4)
  head.oval(0,.081,-.108,.011,.019,.014,skin,M.face,6,4)
 }
 const long=style===7||style===1
 const hood=style===9,cap=style===5||style===4
 const col=hood?lining:cap?shell:hair
 const crown=(a:number,v:number,h=0):V=>{
  const t=cos(a),z=sin(a)
  const rim=clamp(.425+1.171*smooth(-.12,.94,t)-.096*cos(3*a),.4,1.41)
  const angle=lerp(-.417+.75*rim,1.561,v)
  const rx=.094+(style===10?.021:hood?.011:0)
  const x=(rx+h)*z*cos(angle)
  return [x,.111+(.132+h)*sin(angle)-.008*t*v,.008-(.122+h)*t*cos(angle)]
 }
 sculpt(head,(s,t)=>crown(TAU*s,t),n,near?11:5,col,M.hair)
 const locks=new RNG(1467+design)
 if(hood||long){
  const lower=(s:number,t:number):V=>{
   const a=lerp(.729,TAU-.729,s),p=crown(a,.213,.003)
   const y=lerp(hood?-.109:style===7?-.049:.018,p[1],t)
   const r=.113+.026*(1-t)+.004*cos(a*28)
   const u=sin(a)*r+.007*cos(t*6+a)
   const z=.031-cos(a)*(.109+.037*(1-t))
   return [lerp(u,p[0],t*t*t),y+.007*sin(a*17.6+.42)*(1-t),lerp(z,p[2],t*t*t)]
  }
  sculpt(head,lower,n,near?10:4,col,hood?M.textile:M.hair)
  if(hood){
   pipe(head,t=>lower(t,.017),14,.018,lining,M.textile)
   for(const k of [0,1])pipe(head,t=>lower(k,t),8,.009,lining,M.textile)
  }else if(near){
   for(let i=0;i<24;i++){
    const a=i/23
    pipe(head,t=>lower(clamp(a+.014*sin(t*4+7*a)),t),8,t=>.0089*Math.max(.12,sin(pi*t)),hair,M.hair,4)
   }
  }
 }
 for(const k of [-1,1]){
  if(style===8){
   head.oval(.091*k,.093,.006,.033,.061,.047,ink,M.rubber,10,6)
   head.oval(.111*k,.093,.006,.015,.04,.037,piping,M.glow,9,6)
   pipe(head,t=>crown(k*pi*.5,t,.006),9,.011,black,M.rubber,4)
  }
  if(near&&femme&&!hood)head.oval(.081*k,.06,-.003,.005,.014,.005,0xccad70,M.metal,6,5)
  if([4,8,13,14].includes(design)){
   head.oval(.035*k,.112,-.108,.032,.019,.011,0x182029,M.glass,11,6)
   head.beam([.061*k,.111,-.108],[.091*k,.109,.0],.004,steel,M.metal)
   head.beam([.011*k,.114,-.116],[0,.115,-.116],.003,steel,M.metal)
  }
 }
 if(style===10){
  for(let i=0;i<(near?53:11);i++){
   const u=crown(i*2.399,locks.range(.04,.88))
   const radius=locks.range(.018,.034)
   head.oval(...u,radius,radius*.874,radius,hair,M.hair,6,4)
  }
 }else if(style===2||style===3){
  head.oval(0,.204,.113,.051,.056,.046,hair,M.hair,11,6)
  if(style===3)pipe(head,bezier([0,.207,.124],[.013,.18,.2],[.048,.073,.189],[.027,-.049,.194]),10,t=>.041-.023*t,hair,M.hair,8)
 }else if(cap){
  head.oval(0,.18,.009,.104,.077,.122,shell,M.textile,14,6)
  head.oval(0,.165,-.106,.102,.009,.072,shell,M.textile,13,5)
 }else if(style===6){
  head.cyl(0,.173,.015,.172,.014,0xb78242,M.textile,23,.178)
  head.cyl(0,.205,.013,.121,.071,0xce9c5a,M.textile,20,.104)
  head.cyl(0,.192,.013,.117,.02,belt,M.textile,16)
 }else if(near&&!hood){
  for(let i=0;i<44;i++){
   const u=(i+locks.next()*.78)/44*TAU,v=locks.range(.002,.009)
   const sweep=(style===0?.676:.345)*sin(u*.5)
   const stripe=(t:number)=>crown(u+sweep*t,t*.827,.0017+v*sin(pi*t))
   pipe(head,stripe,7,t=>.00187+.00724*sin(pi*t),hair,M.hair,4)
  }
 }
}
const steel=0xbbc3c3

function office(q:Variant){
 const b=new Batch(),fine=q.level===2,woman=q.femme
 const n=fine?26:14
 const contour=smoothChain([
  [woman?.214:.232,-.051,.187],[.197,.043,.157],[woman?.137:.158,.147,.112],
  [woman?.149:.165,.219,.119],[woman?.175:.182,.317,woman?.137:.126],
  [woman?.184:.213,.401,.116],[woman?.183:.202,.438,.099],[.111,.478,.081],[.062,.493,.061]
 ])
 const point=(a:number,t:number,extra=0):V=>{
  const [rx,y,rz]=contour(t)
  const pinch=.0035*sin(15.*a+t*7.)+.0014*cos(34*a-t*8)
  const dr=extra+pinch*(1-smooth(.23,.46,y))
  const x=sin(a)*(rx+dr)
  const z=-cos(a)*(rz+dr)-.005*smooth(.11,.31,y)
  return [x,y,z]
 }
 sculpt(b,(u,v)=>point(TAU*u,v),n,fine?27:13,shell,0,true)
 tailor(b,[[-.069,.137,.101,.01],[-.017,.165,.131],[.066,.152,.111]],0x104,M.textile,n,true)
 b.cyl(0,.492,0,woman?.056:.063,.132,skin,M.face,n,woman?.043:.053)
 tailor(b,[[.449,.109,.091],[.473,.097,.08],[.49,.082,.076],[.512,.078,.072]],lining,M.thread,n,true)
 b.cyl(0,.51,0,.079,.005,shell,M.thread,n,.078)
 // Shirt insert, collar and notched lapels lie on successive shells.
 const angular=(t:number)=>.003+.542*t+.12*t*t
 const shirt=(u:number,t:number)=>point((u*2-1)*angular(t),lerp(.339,.995,t),.003)
 sculpt(b,shirt,8,17,lining,0,true)
 if(!woman){
  const tie=(u:number,t:number)=>point((u*2-1)*(.024+.089*sin(pi*t)),lerp(.371,1,t),.005)
  sculpt(b,tie,5,12,belt,0,true)
  b.oval(0,.459,-.104,.016,.02,.008,piping,M.thread,8,4)
 }
 for(const k of [-1,1]){
  const flap=(u:number,t:number)=>{
   const tip=.07+.347*Math.pow(t,1.11)
   const h=lerp(.322,.759,t)+u*(.016+.029*t)
   const f=t<.76?t*.79:.6+(t-.76)*1.66
   return point(k*(angular(f)-.072+u*tip),h,.01+.009*sin(pi*u)+.005*t)
  }
  sculpt(b,flap,7,12,shell,M.welt,k>0)
  pipe(b,t=>flap(.98,t),11,.0018,print,M.thread,4)
  const turn=(u:number,t:number)=>{
   const a=lerp(.31,.754,t)+(.221+.156*t)*u
   return point(k*a,.972-.211*t+.018*u,.012+.008*sin(pi*u))
  }
  sculpt(b,turn,7,7,shell,M.welt,k<0)
  pipe(b,t=>turn(1,t),7,.002,print,M.thread,4)
  const edge=(t:number)=>point(k*(.584*t-.069),lerp(.34,.978,t),.01)
  pipe(b,edge,11,.0029,shell,M.thread,4)
  const pocket=(u:number,v:number)=>point(k*(.312+u*.585),.241+v*.031+u*.037,.0031)
  sculpt(b,pocket,6,2,shell,12,k>0)
  pipe(b,t=>pocket(t,1),6,.0021,belt,M.thread,4)
  pipe(b,t=>point(k*1.42,lerp(.01,.753,t),.0006),22,.0016,lining,M.thread,4)
  if(fine)for(let j=0;j<2;j++){
   b.oval(...point(k*.126,.266-.069*j,.006),.007,.007,.005,0xc8a36f,M.metal,8,5)
  }
 }
 const pin=point(-.64,.658,.032)
 b.oval(...pin,.011,.012,.006,0xc1ba9e,M.metal,9,6)
 b.oval(...offset(pin,0,0,-.005),.006,.007,.003,piping,M.glow,8,5)
 return b
}
export function streetDress(index:number,lod:number){
 const q=npcLook(index,lod)
 q.player=lod===2
 const model=lod===0?streetwear(q):{...tailoring(q),head:new Batch()}
 if(lod>0&&q.top===7)model.body=office(q)
 const {head,body,legs,arms}=model
 if(lod!==0)headwear(head,q)
 if(lod>0){
  const accent=[2,6,10,13].includes(index)
  if(accent){
   for(const s of [-1,1]){
    body.beam([s*.042,.407,-.142],[s*.016,.359,-.139],.007,piping,M.glow)
    const p=arms[s===1?1:0][1]
    p.cyl(0,-.185,.0,.054,.028,belt,M.rubber,9)
    p.cyl(0,-.189,.0,.055,.006,piping,M.glow,9)
   }
  }
  if(index===2||index===11){
   body.beam([-.042,.468,-.087],[0,.312,-.158],.009,piping,M.thread)
   body.beam([.043,.469,-.082],[0,.312,-.158],.009,piping,M.thread)
   body.box(0,.287,-.158,.049,.069,.003,pearl,M.rubber)
   body.box(0,.289,-.16,.028,.017,.003,hair,M.thread)
  }
 }
 const layers=[body,head,legs[0][0],legs[0][1],arms[0][0],arms[0][1],legs[1][0],legs[1][1],arms[1][0],arms[1][1],legs[0][2],legs[1][2]]
 return join(layers.map((b,i)=>[i,b.geometry()]))
}
export function parasol(){
 const b=new Batch(),h=.814
 const rib=(i:number,t:number):V=>{
  const a=TAU*i/10,r=.609*t
  return [r*sin(a)-.213*t*t,h-.235*t**1.74-.024*sin(pi*t),r*cos(a)+.124*t]
 }
 for(let i=0;i<10;i++){
  const surface=(u:number,t:number)=>{
   const v=between(rib(i,t),rib(i+1,t),u)
   v[1]+=.027*sin(pi*u)*t
   return v
  }
  sculpt(b,surface,3,5,i===0||i===5?piping:lining,M.textile)
  pipe(b,t=>changeY(rib(i,t),-.004),6,.004,belt,M.metal,4)
  pipe(b,t=>surface(t,1),4,.006,i%2?piping:shell,M.glow,3)
 }
 b.tube([0,-.11,0],[0,h+.026,0],.008,steel,M.metal,7)
 b.cyl(0,-.035,0,.017,.193,belt,M.rubber,8)
 return join([[12,b.geometry()]])
}
export function phoneMesh(){
 const b=new Batch()
 b.box(0,0,0,.079,.148,.009,0x191c21,M.rubber)
 b.box(0,0,.005,.074,.14,.002,0x65dfff,M.glow)
 b.oval(.021,.047,-.004,.013,.013,.004,steel,M.metal,8,4)
 return join([[12,b.geometry()]])
}
